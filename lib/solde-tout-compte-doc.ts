// Generator za "SOLDE DE TOUT COMPTE" (končni obračun ob prenehanju delovnega razmerja).
// Dve A4 strani v slogu Komba Cabana (isti okvir in pisave kot Certificat de travail):
// 1) podatki delodajalca/delavca + obračun dopusta, 2) dopis Solde de tout compte s podpisi.

import { EMBEDDED_CERT_FONTS_CSS } from './certifikat-fonts'
import { chamferFrameSvg } from './certifikat-travail-doc'

export type SoldeLeavePeriod = { fromLabel: string; toLabel: string; days: number; paidLabel?: string }
export type SoldeLine = { label: string; days: number; amount: number }

export type SoldeMeta = {
  companyName: string
  companyAddress: string
  representative: string
  employeeName: string
  nickname?: string
  gender: 'f' | 'm'
  fonction: string
  groupe?: string
  hireLabel: string
  endLabel: string
  monthlySalary: number
  rupture: string
  preavisDays: number
  lastPaidNote?: string
  leaves: SoldeLeavePeriod[]
  congesAcquis: number
  lines: SoldeLine[]
  total: number
  totalWords: string
  placeLabel: string
  dateLabel: string
  lodgeName?: string
  locationLine?: string
  logoDataUrl?: string
}

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function formatAr(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} Ar`
}

export function formatDays(n: number): string {
  return String(Math.round(n * 1000) / 1000).replace('.', ',')
}

const UNITS = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
]
const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']

function below100(n: number, isFinal: boolean): string {
  if (n <= 16) return UNITS[n]
  if (n < 20) return `dix-${UNITS[n - 10]}`
  if (n < 70) {
    const t = Math.floor(n / 10)
    const u = n % 10
    if (u === 0) return TENS[t]
    if (u === 1) return `${TENS[t]} et un`
    return `${TENS[t]}-${UNITS[u]}`
  }
  if (n < 80) {
    const r = n - 60
    if (r === 11) return 'soixante et onze'
    return `soixante-${below100(r, false)}`
  }
  const r = n - 80
  if (r === 0) return isFinal ? 'quatre-vingts' : 'quatre-vingt'
  return `quatre-vingt-${below100(r, false)}`
}

function below1000(n: number, isFinal: boolean): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  const parts: string[] = []
  if (h === 1) parts.push('cent')
  else if (h > 1) parts.push(r === 0 && isFinal ? `${UNITS[h]} cents` : `${UNITS[h]} cent`)
  if (r > 0) parts.push(below100(r, isFinal))
  return parts.join(' ')
}

// Število v francoske besede (tradicionalni zapis), npr. 190666 -> "cent quatre-vingt-dix mille six cent soixante-six".
export function numberToFrenchWords(value: number): string {
  const n = Math.round(Math.abs(value))
  if (n === 0) return 'zéro'
  const millions = Math.floor(n / 1_000_000)
  const thousands = Math.floor((n % 1_000_000) / 1000)
  const rest = n % 1000
  const parts: string[] = []
  if (millions > 0) {
    parts.push(`${below1000(millions, true)} ${millions > 1 ? 'millions' : 'million'}`)
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'mille' : `${below1000(thousands, false)} mille`)
  }
  if (rest > 0) parts.push(below1000(rest, true))
  return parts.join(' ')
}

export function buildSoldeToutCompteHtml(m: SoldeMeta): string {
  const civ = m.gender === 'f' ? 'Madame' : 'Monsieur'
  const lodge = m.lodgeName || 'KOMBA CABANA LODGE'
  const taken = m.leaves.reduce((s, l) => s + l.days, 0)
  const solde = m.congesAcquis - taken

  const logo = m.logoDataUrl ? `<img class="logo" src="${m.logoDataUrl}" alt="Komba Cabana" />` : ''
  const divider = `<div class="rule-diamond"><span class="ln"></span><span class="dm">&#9671;&#9670;&#9671;</span><span class="ln"></span></div>`

  const header = (title: string) => `
    ${logo}
    <div class="lodge">${esc(lodge)}</div>
    ${m.locationLine ? `<div class="location">${esc(m.locationLine)}</div>` : ''}
    ${divider}
    <div class="title-row">
      <span class="flourish l"></span>
      <span class="cert-title">${esc(title)}</span>
      <span class="flourish r"></span>
    </div>`

  const row = (k: string, v: string) =>
    v ? `<tr><th>${esc(k)}</th><td>${v}</td></tr>` : ''

  const paidMatch = m.lastPaidNote?.match(/^(.*?)\s*:\s*(.+)$/)
  const lastPaidRow = m.lastPaidNote
    ? paidMatch
      ? row(paidMatch[1], esc(paidMatch[2]))
      : `<tr><td colspan="2" class="full">${esc(m.lastPaidNote)}</td></tr>`
    : ''

  const leaveRows = m.leaves.length
    ? m.leaves
        .map(
          (l) =>
            `<tr><td>Du ${esc(l.fromLabel)} au ${esc(l.toLabel)}${l.paidLabel ? ` · ${esc(l.paidLabel)}` : ''}</td><td class="num">${esc(formatDays(l.days))}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="2" class="empty">Aucun congé pris</td></tr>`

  const lineRows = m.lines
    .map(
      (l) =>
        `<tr><td>${esc(l.label)}</td><td class="num">${esc(formatDays(l.days))}</td><td class="num">${esc(formatAr(l.amount))}</td></tr>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Solde de tout compte — ${esc(m.employeeName)}</title>
<style>
  ${EMBEDDED_CERT_FONTS_CSS}
  :root { --ink:#202821; --muted:#706b62; --line:#2e3b2f; --green:#4c684e; --gold:#a27c4d; --paper:#ffffff; --soft:#f6f2ea; }
  * { box-sizing: border-box; }
  html, body { margin:0; padding:0; }
  body {
    background:#ece7e1; color:var(--ink);
    font-family:'Cormorant Garamond', Georgia, 'Times New Roman', serif;
    padding:24px; display:flex; flex-direction:column; align-items:center; gap:24px;
    -webkit-font-smoothing:antialiased;
  }
  .page { width:210mm; height:297mm; background:var(--paper); padding:11mm; position:relative; overflow:hidden; }
  .frame-border { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2; }
  .frame { position:relative; height:100%; padding:12mm 18mm 12mm; display:flex; flex-direction:column; align-items:center; text-align:center; }

  .logo { width:128px; height:auto; }
  .lodge { font-size:14px; letter-spacing:5px; font-weight:600; margin-top:6px; }
  .location { font-size:10.5px; letter-spacing:4px; color:var(--muted); margin-top:4px; }
  .rule-diamond { display:flex; align-items:center; justify-content:center; gap:12px; margin:10px 0; width:220px; }
  .rule-diamond .ln { flex:1; height:1px; background:linear-gradient(90deg, transparent, var(--line) 45%, var(--line) 55%, transparent); opacity:.7; }
  .rule-diamond .dm { color:var(--gold); font-size:10px; letter-spacing:3px; }
  .title-row { display:flex; align-items:center; justify-content:center; gap:16px; margin-bottom:6px; }
  .title-row .flourish { flex:0 0 60px; height:1px; background:linear-gradient(90deg, transparent, var(--line)); opacity:.8; }
  .title-row .flourish.r { background:linear-gradient(90deg, var(--line), transparent); }
  .cert-title { font-size:21px; letter-spacing:5px; font-weight:600; text-transform:uppercase; white-space:nowrap; }

  .content { width:100%; text-align:left; font-size:14.5px; line-height:1.5; }
  h3 { font-size:11.5px; letter-spacing:3.5px; text-transform:uppercase; color:var(--gold); font-weight:700; margin:14px 0 6px; padding-bottom:4px; border-bottom:1px solid #e4dccd; }
  table { width:100%; border-collapse:collapse; }
  .kv th { width:46%; text-align:left; font-weight:500; color:var(--muted); padding:3px 0; vertical-align:top; }
  .kv td { padding:3px 0; font-weight:600; }
  .grid { border:1px solid #e4dccd; }
  .grid th { background:var(--soft); text-align:left; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:var(--muted); font-weight:700; padding:6px 10px; border-bottom:1px solid #e4dccd; }
  .grid td { padding:5px 10px; border-bottom:1px solid #efe9de; }
  .grid .num, .grid th.num { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
  .grid tr.total td { background:var(--soft); font-weight:700; border-top:1px solid #d9cfbd; border-bottom:none; }
  .grid .empty { color:var(--muted); font-style:italic; text-align:center; }
  .summary { display:flex; gap:10px; margin-top:10px; }
  .summary div { flex:1; border:1px solid #e4dccd; border-radius:6px; padding:8px 10px; text-align:center; }
  .summary span { display:block; font-size:10.5px; letter-spacing:2px; text-transform:uppercase; color:var(--muted); }
  .summary strong { font-size:17px; font-weight:700; }
  .note { margin-top:6px; color:var(--muted); font-style:italic; }
  .lines { margin:0; }
  .kv td.full { padding:3px 0; font-weight:600; }
  .kv.sum { margin-top:10px; }
  .letter-meta { justify-content:flex-end; }

  .letter-meta { display:flex; justify-content:space-between; gap:12px; margin-top:6px; }
  .letter-meta .to { text-align:right; }
  .object { margin:12px 0 4px; font-weight:700; }
  .para { margin:8px 0; text-wrap:pretty; }
  .words { margin:10px 0 4px; padding:8px 12px; background:var(--soft); border-left:2px solid var(--gold); }
  .signs { display:flex; justify-content:space-between; gap:24px; margin-top:auto; padding-top:10px; width:100%; }
  .signs > div { flex:1; text-align:center; font-size:13.5px; line-height:1.45; }
  .signs .who { font-weight:700; font-size:14.5px; }
  .signs .hint { color:var(--muted); font-style:italic; font-size:12px; margin-top:4px; }
  .signs .box { height:24mm; border-bottom:1px solid #cfc5b3; margin:6px 12px 0; }

  html, body, .page, .frame, .frame-border { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  @page { size:A4 portrait; margin:0; }
  @media print {
    body { background:#fff; padding:0; gap:0; display:block; }
    .page { width:210mm; height:297mm; page-break-after:always; break-after:page; }
    .page:last-child { page-break-after:auto; break-after:auto; }
  }
</style>
</head>
<body>
  <div class="page">
    ${chamferFrameSvg()}
    <div class="frame">
      ${header('Fin de contrat')}
      <div class="content">
        <h3>Employeur</h3>
        <p class="lines"><strong>${esc(m.companyName)}</strong><br/>${esc(m.companyAddress)}<br/>Représentée par Monsieur ${esc(m.representative)}, Gérant</p>

        <h3>Salarié</h3>
        <table class="kv">
          ${row('Nom et prénom', esc(m.employeeName))}
          ${row('Surnom', esc(m.nickname || ''))}
          ${row('Fonction', esc(m.fonction))}
          ${row('Groupe professionnel', esc(m.groupe || ''))}
          ${row("Date d'embauche", esc(m.hireLabel))}
          ${row('Date de fin de contrat', esc(m.endLabel))}
          ${row('Salaire mensuel', esc(formatAr(m.monthlySalary)))}
          ${m.rupture ? `<tr><td colspan="2" class="full">${esc(m.rupture)}</td></tr>` : ''}
          ${m.preavisDays > 0 ? row('Préavis non effectué et indemnisé', `${esc(formatDays(m.preavisDays))} jours`) : ''}
          ${lastPaidRow}
        </table>

        <h3>Décompte des congés payés</h3>
        <table class="grid">
          <thead><tr><th>Période</th><th class="num">Jours pris</th></tr></thead>
          <tbody>
            ${leaveRows}
            <tr class="total"><td>Total des congés pris</td><td class="num">${esc(formatDays(taken))}</td></tr>
          </tbody>
        </table>
        <table class="kv sum">
          <tr><th>Congés acquis</th><td>${esc(formatDays(m.congesAcquis))} jours</td></tr>
          <tr><th>Congés pris</th><td>${esc(formatDays(taken))} jours</td></tr>
          <tr><th>Solde des congés</th><td>${esc(formatDays(solde))} jours</td></tr>
        </table>
      </div>
    </div>
  </div>

  <div class="page">
    ${chamferFrameSvg()}
    <div class="frame">
      ${header('Solde de tout compte')}
      <div class="content">
        <div class="letter-meta">
          <div class="to">${esc(m.placeLabel)}, le ${esc(m.dateLabel)}<br/><br/>À ${civ} ${esc(m.employeeName)}</div>
        </div>
        <p class="object">Objet&nbsp;: Solde de tout compte</p>
        <p class="para">Nous soussignés, la société <strong>${esc(m.companyName)}</strong>, représentée par Monsieur <strong>${esc(m.representative)}</strong>, Gérant, établissons le présent décompte des sommes dues à ${civ} <strong>${esc(m.employeeName)}</strong> à l'occasion de la cessation de son contrat de travail en date du ${esc(m.endLabel)}.</p>

        <table class="grid">
          <thead><tr><th>Désignation</th><th class="num">Nombre de jours</th><th class="num">Montant</th></tr></thead>
          <tbody>
            ${lineRows}
            <tr class="total"><td>Total à payer</td><td></td><td class="num">${esc(formatAr(m.total))}</td></tr>
          </tbody>
        </table>

        <p class="words">Arrêté le présent décompte à la somme de <strong>${esc(m.totalWords)} ariary</strong>.</p>
        ${m.lastPaidNote ? `<p class="para">${esc(m.lastPaidNote.replace(/\s*:\s*déjà payé\.?$/i, ' a déjà été intégralement payé.'))}</p>` : ''}
        <p class="para">Fait à ${esc(m.placeLabel)}, le ${esc(m.dateLabel)}, en deux exemplaires.</p>
      </div>

      <div class="signs">
        <div>
          <div>Le salarié</div>
          <div class="who">${civ} ${esc(m.employeeName)}</div>
          <div class="hint">Signature précédée de la mention «&nbsp;Somme reçue&nbsp;»</div>
          <div class="box"></div>
        </div>
        <div>
          <div>L'employeur</div>
          <div class="who">Monsieur ${esc(m.representative)}</div>
          <div>Gérant – ${esc(m.companyName)}</div>
          <div class="hint">Signature et cachet de la société</div>
          <div class="box"></div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`
}
