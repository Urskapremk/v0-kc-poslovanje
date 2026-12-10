'use client'

import React, { useMemo, useRef, useState } from 'react'
import { Plus, Printer, Trash2 } from 'lucide-react'
import { getUsedAnnualLeaveRanges } from '@/app/actions/leave'
import {
  buildSoldeToutCompteHtml,
  formatAr,
  formatDays,
  numberToFrenchWords,
} from '@/lib/solde-tout-compte-doc'

type StaffLite = {
  id: string
  staffName: string
  staffType?: string
  firstName?: string
  lastName?: string
  nickname?: string
  gender?: string
  startDate?: string | null
  endDate?: string | null
  wageCategory?: string
  monthlySalary?: string
  officialSalary?: string
  company?: string
}

type Leave = { id: string; from: string; to: string; paid?: boolean }

const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function parseISO(iso: string): Date | null {
  if (!iso) return null
  const d = new Date(iso + 'T00:00:00')
  return isNaN(d.getTime()) ? null : d
}

function slashDate(iso: string): string {
  const d = parseISO(iso)
  if (!d) return ''
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function longDateFr(iso: string): string {
  const d = parseISO(iso)
  if (!d) return ''
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]} ${d.getFullYear()}`
}

function leaveDays(from: string, to: string): number {
  const a = parseISO(from)
  const b = parseISO(to)
  if (!a || !b || b < a) return 0
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1
}

function joursLabel(n: number): string {
  return `${formatDays(n)} ${Math.abs(n) === 1 ? 'jour' : 'jours'}`
}

function isVelo(s: StaffLite): boolean {
  return [s.staffName, s.nickname, s.firstName, s.lastName].some((part) => {
    const name = (part || '').trim().toLowerCase()
    return name === 'velo' || name.includes('manavelo')
  })
}

// The staff card keeps the 300 000 Ar cost figure. Velo's fin de contrat
// uses the contractual 320 000 Ar, so a fresh open does not recalculate
// préavis and décembre from the cost salary.
const VELO_CONTRACT_SALARY_AR = 320000

function certificateMonthlySalary(s: StaffLite): number {
  if (isVelo(s)) return VELO_CONTRACT_SALARY_AR
  return Number(s.officialSalary || s.monthlySalary || 0)
}

function previousMonthNote(endISO: string): string {
  const d = parseISO(endISO)
  if (!d) return ''
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1)
  return `Salaire de ${MONTHS_FR[prev.getMonth()]} ${prev.getFullYear()} : déjà payé`
}

async function loadLogoDataUrl(): Promise<string | undefined> {
  try {
    const res = await fetch('/images/komba-logo-color.png')
    const blob = await res.blob()
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = () => resolve(undefined)
      reader.readAsDataURL(blob)
    })
  } catch {
    return undefined
  }
}

function printHtmlDoc(html: string) {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow?.document
  if (!doc) return
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => document.body.removeChild(iframe), 1000)
  }, 500)
}

const labelCls = 'text-[11px] uppercase tracking-wide text-white/40'
const inputCls =
  'rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-white/25 focus:border-[#c59b5b]/50 focus:outline-none'

export default function SoldeToutCompteForm({ staff }: { staff: StaffLite[] }) {
  const [staffId, setStaffId] = useState('')
  const [company, setCompany] = useState<'sarl' | 'tourism'>('sarl')
  const [name, setName] = useState('')
  const [nickname, setNickname] = useState('')
  const [gender, setGender] = useState<'f' | 'm'>('m')
  const [fonction, setFonction] = useState('')
  const [groupe, setGroupe] = useState('')
  const [hireISO, setHireISO] = useState('')
  const [endISO, setEndISO] = useState(todayISO())
  const [salary, setSalary] = useState('')
  const [rupture, setRupture] = useState("Rupture du contrat à l'initiative de l'employeur")
  const [preavisDays, setPreavisDays] = useState('8')
  const [workedDaysOverride, setWorkedDaysOverride] = useState<string | null>(null)
  const [noteOverride, setNoteOverride] = useState<string | null>(null)
  const [leaves, setLeaves] = useState<Leave[]>([])
  const [acquis, setAcquis] = useState('')
  const [place, setPlace] = useState('Nosy Be')
  const [docISO, setDocISO] = useState(todayISO())
  const [printing, setPrinting] = useState(false)
  const leaveLoad = useRef(0)

  async function handleSelectStaff(id: string) {
    setStaffId(id)
    const s = staff.find((m) => m.id === id)
    if (!s) return
    const last = (s.lastName || '').toUpperCase()
    setName(`${last} ${s.firstName || ''}`.trim() || s.staffName)
    setNickname(s.nickname || '')
    if (s.gender === 'Z') setGender('f')
    else if (s.gender === 'M') setGender('m')
    if (s.startDate) setHireISO(String(s.startDate).slice(0, 10))
    if (s.endDate) setEndISO(String(s.endDate).slice(0, 10))
    if (s.wageCategory) setGroupe(s.wageCategory)
    const sal = certificateMonthlySalary(s)
    if (sal > 0) setSalary(String(sal))
    if (s.company === 'tourism' || s.company === 'sarl') setCompany(s.company)
    setWorkedDaysOverride(null)
    setNoteOverride(null)
    const token = ++leaveLoad.current
    setLeaves([])
    const ranges = await getUsedAnnualLeaveRanges(id)
    if (token !== leaveLoad.current) return
    setLeaves(ranges.map((r) => ({ id: r.id, from: r.from, to: r.to, paid: true })))
  }

  const salaryNum = Number(salary) || 0
  const daily = salaryNum / 30
  const preavisNum = Number(preavisDays.replace(',', '.')) || 0
  const endDate = parseISO(endISO)
  const workedDays = workedDaysOverride ?? String(endDate ? endDate.getDate() : 0)
  const workedNum = Number(workedDays.replace(',', '.')) || 0
  const lastPaidNote = noteOverride ?? previousMonthNote(endISO)
  const acquisNum = Number(acquis.replace(',', '.')) || 0
  const takenNum = leaves.reduce((s, l) => s + leaveDays(l.from, l.to), 0)
  const soldeConges = Math.max(0, acquisNum - takenNum)
  const endMonthLabel = endDate ? `${MONTHS_FR[endDate.getMonth()]} ${endDate.getFullYear()}` : ''

  const lines = useMemo(() => {
    const out: { label: string; days: number; amount: number }[] = []
    if (preavisNum > 0)
      out.push({ label: 'Indemnité compensatrice de préavis', days: preavisNum, amount: Math.round(daily * preavisNum) })
    if (workedNum > 0)
      out.push({ label: `Salaire du mois de ${endMonthLabel}`, days: workedNum, amount: Math.round(daily * workedNum) })
    if (soldeConges > 0)
      out.push({ label: 'Indemnité compensatrice de congés payés', days: soldeConges, amount: Math.round(daily * soldeConges) })
    return out
  }, [daily, preavisNum, workedNum, soldeConges, endMonthLabel])

  const total = lines.reduce((s, l) => s + l.amount, 0)

  function buildHtml(logoDataUrl: string | undefined) {
    const companyName = company === 'tourism' ? 'SARL KOMBA CABANA TOURISM' : 'SARL KOMBA CABANA'
    return buildSoldeToutCompteHtml({
        companyName,
        companyAddress: 'Andrekareka – Nosy Be',
        representative: 'Borut RETELJ',
        employeeName: name.trim() || '—',
        nickname: nickname.trim(),
        gender,
        fonction: fonction.trim() || '—',
        groupe: groupe.trim(),
        hireLabel: slashDate(hireISO),
        endLabel: longDateFr(endISO),
        monthlySalary: salaryNum,
        rupture: rupture.trim(),
        preavisDays: preavisNum,
        lastPaidNote: lastPaidNote.trim(),
        leaves: leaves
          .filter((l) => l.from && l.to)
          .map((l) => ({
            fromLabel: slashDate(l.from),
            toLabel: slashDate(l.to),
            days: leaveDays(l.from, l.to),
            paidLabel: l.paid ? 'payé' : undefined,
          })),
        congesAcquis: acquisNum,
        lines,
        total,
        totalWords: numberToFrenchWords(total),
        placeLabel: place.trim() || 'Nosy Be',
        dateLabel: longDateFr(docISO),
        lodgeName: 'KOMBA CABANA LODGE',
        locationLine: 'NOSY KOMBA · MADAGASCAR',
        logoDataUrl,
      })
  }

  const previewHtml = buildHtml('/images/komba-logo-color.png')

  async function handlePrint() {
    setPrinting(true)
    try {
      const logoDataUrl = await loadLogoDataUrl()
      printHtmlDoc(buildHtml(logoDataUrl))
    } finally {
      setPrinting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <button
          onClick={handlePrint}
          disabled={printing || !name.trim() || salaryNum <= 0}
          className="flex items-center gap-2 rounded-xl border border-[#c59b5b]/30 bg-[#c59b5b]/20 px-4 py-2 text-sm font-medium text-[#c59b5b] transition-colors hover:bg-[#c59b5b]/30 disabled:opacity-40"
        >
          <Printer className="h-4 w-4" />
          {printing ? 'Préparation…' : 'Imprimer / exporter PDF'}
        </button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">Salarié</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Société</span>
            <select className={`${inputCls} [color-scheme:dark]`} value={company} onChange={(e) => setCompany(e.target.value as 'sarl' | 'tourism')}>
              <option value="sarl" className="bg-[#143a49]">SARL Komba Cabana</option>
              <option value="tourism" className="bg-[#143a49]">SARL Komba Cabana Tourism</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Choisir le salarié</span>
            <select className={`${inputCls} [color-scheme:dark]`} value={staffId} onChange={(e) => handleSelectStaff(e.target.value)}>
              <option value="" className="bg-[#143a49]">— saisie manuelle —</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#143a49]">
                  {`${s.lastName || ''} ${s.firstName || ''}`.trim() || s.staffName}
                  {s.staffType ? ` · ${s.staffType}` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Nom et prénom (NOM Prénom)</span>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="p. ex. MANAVELO Arson" />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Surnom</span>
            <input className={inputCls} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="p. ex. Velo" />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Sexe</span>
            <select className={`${inputCls} [color-scheme:dark]`} value={gender} onChange={(e) => setGender(e.target.value as 'f' | 'm')}>
              <option value="m">Homme (Monsieur)</option>
              <option value="f">Femme (Madame)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Fonction</span>
            <input className={inputCls} value={fonction} onChange={(e) => setFonction(e.target.value)} placeholder="p. ex. Jardinier non qualifié" />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Groupe professionnel</span>
            <input className={inputCls} value={groupe} onChange={(e) => setGroupe(e.target.value)} placeholder="p. ex. Groupe 1" />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Salaire mensuel (Ar)</span>
            <input className={inputCls} inputMode="numeric" value={salary} onChange={(e) => setSalary(e.target.value.replace(/[^\d]/g, ''))} placeholder="320000" />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Date d'embauche</span>
            <input type="date" className={`${inputCls} [color-scheme:dark]`} value={hireISO} onChange={(e) => setHireISO(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Date de fin de contrat</span>
            <input
              type="date"
              className={`${inputCls} [color-scheme:dark]`}
              value={endISO}
              onChange={(e) => {
                setEndISO(e.target.value)
                setWorkedDaysOverride(null)
                setNoteOverride(null)
              }}
            />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className={labelCls}>Motif de rupture</span>
            <input className={inputCls} value={rupture} onChange={(e) => setRupture(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Préavis non effectué et indemnisé (jours)</span>
            <input className={inputCls} value={preavisDays} onChange={(e) => setPreavisDays(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Jours travaillés du dernier mois</span>
            <input className={inputCls} value={workedDays} onChange={(e) => setWorkedDaysOverride(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className={labelCls}>Note sur le salaire déjà payé</span>
            <input className={inputCls} value={lastPaidNote} onChange={(e) => setNoteOverride(e.target.value)} />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">Congés payés</h3>
          <button
            onClick={() => setLeaves((l) => [...l, { id: `${Date.now()}`, from: '', to: '' }])}
            className="flex items-center gap-1 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" /> Ajouter une période
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {leaves.length === 0 && <p className="text-xs text-white/40">Aucune période de congé saisie.</p>}
          {leaves.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Du"
                className={`${inputCls} [color-scheme:dark]`}
                value={l.from}
                onChange={(e) => setLeaves((all) => all.map((x) => (x.id === l.id ? { ...x, from: e.target.value } : x)))}
              />
              <span className="text-white/40">–</span>
              <input
                type="date"
                aria-label="Au"
                className={`${inputCls} [color-scheme:dark]`}
                value={l.to}
                onChange={(e) => setLeaves((all) => all.map((x) => (x.id === l.id ? { ...x, to: e.target.value } : x)))}
              />
              <span className="min-w-16 text-sm text-white/70">{joursLabel(leaveDays(l.from, l.to))}</span>
              {l.paid ? <span className="text-sm font-medium text-[#8fae92]">payé</span> : null}
              <button
                onClick={() => setLeaves((all) => all.filter((x) => x.id !== l.id))}
                aria-label="Retirer la période"
                className="rounded-lg p-2 text-white/40 hover:bg-white/5 hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Congés acquis</span>
            <input className={inputCls} value={acquis} onChange={(e) => setAcquis(e.target.value)} placeholder="p. ex. 16,875" />
          </label>
          <div className="flex flex-col gap-1">
            <span className={labelCls}>Congés pris</span>
            <span className="py-2 text-sm text-white">{joursLabel(takenNum)}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className={labelCls}>Solde</span>
            <span className="py-2 text-sm font-semibold text-[#c59b5b]">{joursLabel(soldeConges)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">Décompte</h3>
        <div className="flex flex-col divide-y divide-white/5 text-sm">
          {lines.map((l) => (
            <div key={l.label} className="flex items-center justify-between gap-3 py-2">
              <span className="text-white/70">{l.label}</span>
              <span className="text-white/50">{joursLabel(l.days)}</span>
              <span className="min-w-28 text-right text-white">{formatAr(l.amount)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 py-2 font-semibold">
            <span className="text-white">Total à payer</span>
            <span className="text-[#c59b5b]">{formatAr(total)}</span>
          </div>
        </div>
        <p className="mt-2 text-xs text-white/40">Taux journalier = salaire mensuel / 30 · {numberToFrenchWords(total)} ariary</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Lieu</span>
            <input className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Date du document</span>
            <input type="date" className={`${inputCls} [color-scheme:dark]`} value={docISO} onChange={(e) => setDocISO(e.target.value)} />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="mb-1 text-sm font-semibold text-white">Aperçu du document</h3>
        <p className="mb-3 text-xs text-white/40">Le document se calcule à partir des données ci-dessus.</p>
        <div className="overflow-x-auto rounded-xl bg-[#e9e4da] p-4">
          <iframe
            title="Aperçu du solde de tout compte"
            srcDoc={previewHtml}
            className="mx-auto block h-[1180px] w-[820px] max-w-none rounded-md border-0 bg-card shadow-lg"
          />
        </div>
      </div>
    </div>
  )
}
