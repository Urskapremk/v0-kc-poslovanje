// SHARED konstante/tipi za modul Pogodbe o zaposlitvi.
// NE sme imeti 'use server' (izvazamo tudi konstante in tipe).

export type ContractType = 'CDI' | 'CDD' | 'essai' | 'delo'
export type ContractLanguage = 'fr' | 'sl' | 'bilingual'
export type ContractStatus = 'draft' | 'active' | 'expired' | 'terminated' | 'archived'

export const CONTRACT_TYPES: Record<ContractType, { sl: string; fr: string }> = {
  CDI: { sl: 'Pogodba za nedoločen čas', fr: 'Contrat à Durée Indéterminée (CDI)' },
  CDD: { sl: 'Pogodba za določen čas', fr: 'Contrat à Durée Déterminée (CDD)' },
  essai: { sl: 'Poskusno delo', fr: "Contrat à l'essai" },
  delo: { sl: 'Pogodba o delu', fr: 'Pogodba o delu' },
}

export const CONTRACT_LANGUAGES: Record<ContractLanguage, string> = {
  fr: 'Francosko',
  sl: 'Slovensko',
  bilingual: 'Dvojezično (FR + SL)',
}

export const CONTRACT_STATUSES: Record<ContractStatus, { label: string; color: string }> = {
  draft: { label: 'Osnutek', color: '#98a3a2' },
  active: { label: 'Aktivna', color: '#8fae92' },
  expired: { label: 'Potekla', color: '#c59b5b' },
  terminated: { label: 'Prekinjena', color: '#e88' },
  archived: { label: 'Arhivirana', color: '#7fa8b8' },
}

// Privzeti delovni pogoji (urejljivo na pogodbi)
export const DEFAULT_WORK_HOURS = '40 heures par semaine'
export const DEFAULT_WORK_LOCATION = 'Nosy Komba, Madagascar'

// Pogodba o delu: občasno delo, ki ni zaposlitev. Ime in osebni podatki se vpišejo
// na pogodbo. Sedež, NIF, STAT, RCS in zastopnik pridejo iz podatkov podjetja;
// polje, ki tam ni vpisano, ostane prazna črta.
export const DELO_COMPANY_NAME = 'KOMBA CABANA SARL'
export const DELO_WORK_HOURS = '8 ur na dan, 40 ur na teden'
export const DELO_WORK_HOURS_FR = '8 heures par jour, 40 heures par semaine'
export const DELO_FOOD_SL = 'Delavec si hrano plača sam. Nadomestilo je všteto v plačilo.'
export const DELO_FOOD_FR = "Le travailleur paie sa nourriture lui-même. L'indemnité est comprise dans la rémunération."
export const DELO_WORK_LOCATION = 'Komba Cabana, Nosy Komba, Madagascar'
export const DELO_BLANK = '______________________________'
export const DELO_ORDER_GIVER = 'Borut Retelj'
export const DELO_ORDER_GIVER_GEN = 'Boruta Retelja'

// Nasa delovna mesta (FR naziv se izpise na pogodbo, SL opis za izbiro v UI).
// defaultCategory + defaultIndex = zacasna uradna nastavitev (OS1-2A / 1773) do potrditve racunovodje.
export const JOB_TITLES: { fr: string; sl: string; defaultCategory: string; defaultIndex: string }[] = [
  { fr: 'Femme de chambre', sl: 'Sobarica', defaultCategory: 'OS1-2A', defaultIndex: '1773' },
  { fr: 'Jardinier', sl: 'Vrtnar', defaultCategory: 'OS1-2A', defaultIndex: '1773' },
  { fr: 'Commis cuisine', sl: 'Kuhinjski pomočnik', defaultCategory: 'OS1-2A', defaultIndex: '1773' },
  { fr: 'Cuisinier', sl: 'Kuhar', defaultCategory: 'OS1-2A', defaultIndex: '1773' },
  { fr: 'Serveur', sl: 'Natakar', defaultCategory: 'OS1-2A', defaultIndex: '1773' },
]

// Privzete vrednosti za vsa delovna mesta (do uradne potrditve racunovodje)
export const DEFAULT_CATEGORY = 'OS1-2A'
export const DEFAULT_INDEX = '1773'

export type ContractSnapshot = {
  firstName?: string
  lastName?: string
  staffName?: string
  gender?: string
  dateOfBirth?: string | null
  placeOfBirth?: string
  nationality?: string
  fatherName?: string
  motherName?: string
  documentNumber?: string
  cnapsNumber?: string
  ominoNumber?: string
  address?: string
  phone?: string
  email?: string
}

export type CompanySettings = {
  id: string
  name: string
  address: string
  nifNumber: string
  statNumber: string
  rcsNumber: string
  repName: string
  repTitle: string
}

export type Contract = {
  id: string
  contractNumber: string
  staffId: string
  staffName: string
  company: string
  contractType: ContractType
  jobTitle: string
  category: string
  index: string
  startDate: string | null
  endDate: string | null
  trialMonths: number
  salary: number
  workLocation: string
  workHours: string
  language: ContractLanguage
  status: ContractStatus
  snapshot: ContractSnapshot | null
  notes: string
  signedAt: string | null
  createdAt: string
  updatedAt: string
}

// --- Pomozne funkcije ---

export function formatDateFr(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateFrLong(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function deloShownLanguage(language: string | null | undefined): 'sl' | 'fr' | 'bilingual' {
  if (language === 'fr' || language === 'bilingual') return language
  return 'sl'
}

export function formatDateSl(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('sl-SI', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function genderLabelFr(g: string | undefined): string {
  if (g === 'M') return 'Monsieur'
  if (g === 'Z' || g === 'F') return 'Madame'
  return ''
}

// Stevilka pogodbe: KC-{COMPANY}-{LETO}-{ZAP}
// npr. KC-TOURISM-2026-001
export function buildContractNumber(companyId: string, year: number, seq: number): string {
  const comp = companyId === 'sarl' ? 'SARL' : 'TOURISM'
  return `KC-${comp}-${year}-${String(seq).padStart(3, '0')}`
}

// Polno ime zaposlenega iz snapshota (priimek + ime, sicer staffName)
export function fullNameFromSnapshot(s: ContractSnapshot | null, fallback: string): string {
  if (!s) return fallback
  const composed = [s.lastName, s.firstName].filter(Boolean).join(' ').trim()
  return composed || s.staffName || fallback
}

// Stevilka v francoskem zapisu
function fr(n: number): string {
  return new Intl.NumberFormat('fr-FR').format(Math.round(n))
}

// Razclenitev place (po konvenciji aplikacije: vneseni salary = NETO placa)
// CNAPS 1%, OMINO 1% od bruto; IRSA 3000 ce je osnova 262680-423000.
export type ContractSalaryBreakdown = {
  net: number
  cnaps: number
  omino: number
  irsa: number
  totalDeductions: number
  gross: number
}

export function contractSalaryBreakdown(net: number): ContractSalaryBreakdown {
  // bruto = neto + odbitki; odbitki = CNAPS(1%)+OMINO(1%) od bruto + IRSA
  // Po payroll modulu: cnaps/omino se racunata od osnove (neto), IRSA pavsal.
  const cnaps = Math.round(net * 0.01)
  const omino = Math.round(net * 0.01)
  const irsa = net >= 262680 && net <= 423000 ? 3000 : 0
  const totalDeductions = cnaps + omino + irsa
  const gross = net + totalDeductions
  return { net, cnaps, omino, irsa, totalDeductions, gross }
}

// Pretvori stevilo v besede (francosko) za znesek place - poenostavljeno za tipicne place
function numberToFrenchWords(n: number): string {
  // Za znesek place je dovolj priblizek; ce ni v slovarju, vrnemo stevilko + "ariary"
  return `${fr(n)} ariary`
}

export type ContractArticle = { num: string; title: string; body: string }

export function isDeloContract(contractType: string | null | undefined): boolean {
  return contractType === 'delo'
}

// 700000 → 700.000
export function formatMga(n: number): string {
  const rounded = Math.round(Number.isFinite(n) ? n : 0)
  const sign = rounded < 0 ? '-' : ''
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

const SL_ONES = ['', 'ena', 'dva', 'tri', 'štiri', 'pet', 'šest', 'sedem', 'osem', 'devet']
const SL_TEENS = ['deset', 'enajst', 'dvanajst', 'trinajst', 'štirinajst', 'petnajst', 'šestnajst', 'sedemnajst', 'osemnajst', 'devetnajst']
const SL_TENS = ['', '', 'dvajset', 'trideset', 'štirideset', 'petdeset', 'šestdeset', 'sedemdeset', 'osemdeset', 'devetdeset']
const SL_HUNDREDS = ['', 'sto', 'dvesto', 'tristo', 'štiristo', 'petsto', 'šeststo', 'sedemsto', 'osemsto', 'devetsto']

function slUnder100(n: number): string {
  if (n < 10) return SL_ONES[n]
  if (n < 20) return SL_TEENS[n - 10]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  if (ones === 0) return SL_TENS[tens]
  const one = ones === 1 ? 'en' : SL_ONES[ones]
  return `${one}in${SL_TENS[tens]}`
}

function slUnder1000(n: number): string {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  return [SL_HUNDREDS[hundreds], rest ? slUnder100(rest) : ''].filter(Boolean).join(' ')
}

// Celotno število v slovenščini (npr. 700000 → sedemsto tisoč).
export function numberToSlovenian(n: number): string {
  const v = Math.abs(Math.round(n))
  if (v === 0) return 'nič'
  const millions = Math.floor(v / 1_000_000)
  const thousands = Math.floor((v % 1_000_000) / 1000)
  const rest = v % 1000
  const parts: string[] = []
  if (millions === 1) parts.push('milijon')
  else if (millions === 2) parts.push('dva milijona')
  else if (millions === 3 || millions === 4) parts.push(`${slUnder1000(millions)} milijone`)
  else if (millions > 4) parts.push(`${slUnder1000(millions)} milijonov`)
  if (thousands === 1) parts.push('tisoč')
  else if (thousands > 1) parts.push(`${slUnder1000(thousands)} tisoč`)
  if (rest) parts.push(slUnder1000(rest))
  return parts.join(' ')
}

const FR_ONES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize']

function frUnder100(n: number, final: boolean): string {
  if (n < 17) return FR_ONES[n]
  if (n < 20) return `dix-${FR_ONES[n - 10]}`
  if (n < 70) {
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']
    const t = Math.floor(n / 10)
    const o = n % 10
    if (o === 0) return tens[t]
    if (o === 1) return `${tens[t]} et un`
    return `${tens[t]}-${FR_ONES[o]}`
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${frUnder100(n - 60, true)}`
  if (n === 80) return final ? 'quatre-vingts' : 'quatre-vingt'
  return `quatre-vingt-${frUnder100(n - 80, true)}`
}

function frUnder1000(n: number, final: boolean): string {
  if (n < 100) return frUnder100(n, final)
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  let hundred = hundreds === 1 ? 'cent' : `${FR_ONES[hundreds]} cent`
  if (final && rest === 0 && hundreds > 1) hundred += 's'
  return rest ? `${hundred} ${frUnder100(rest, true)}` : hundred
}

// 700000 → sept cent mille
export function numberToFrench(n: number): string {
  const v = Math.abs(Math.round(n))
  if (v === 0) return 'zéro'
  const millions = Math.floor(v / 1_000_000)
  const thousands = Math.floor((v % 1_000_000) / 1000)
  const rest = v % 1000
  const parts: string[] = []
  if (millions === 1) parts.push('un million')
  else if (millions > 1) parts.push(`${frUnder1000(millions, false)} millions`)
  if (thousands === 1) parts.push('mille')
  else if (thousands > 1) parts.push(`${frUnder1000(thousands, false)} mille`)
  if (rest) parts.push(frUnder1000(rest, true))
  return parts.join(' ')
}

export function mgaWordsFr(n: number): string {
  return `${numberToFrench(n)} ariary malgaches`
}

export function mgaWords(n: number): string {
  const words = numberToSlovenian(n)
  const v = Math.abs(Math.round(n))
  const lastTwo = v % 100
  const last = v % 10
  if (lastTwo !== 11 && last === 1) return `${words} malgaški ariary`
  if (lastTwo !== 12 && last === 2) return `${words} malgaška ariarija`
  if (lastTwo < 10 && (last === 3 || last === 4)) return `${words} malgaški ariariji`
  return `${words} malgaških ariarijev`
}

export function deloBlank(value: string | null | undefined): string {
  const text = (value ?? '').trim()
  return text || DELO_BLANK
}

// Zastopnik iz shranjenih podatkov podjetja. Naziv se doda le, če je vpisan.
export function deloRepresentative(company?: Pick<CompanySettings, 'repName' | 'repTitle'> | null): string {
  const name = (company?.repName ?? '').trim()
  const title = (company?.repTitle ?? '').trim()
  return deloBlank([name, title].filter(Boolean).join(', '))
}

export function deloBirthLine(
  snapshot: ContractSnapshot | null | undefined,
  language: 'sl' | 'fr' = 'sl',
): string {
  const date = language === 'fr' ? formatDateFrLong(snapshot?.dateOfBirth) : formatDateSl(snapshot?.dateOfBirth)
  const place = (snapshot?.placeOfBirth ?? '').trim()
  return deloBlank([date, place].filter(Boolean).join(', '))
}

function deloHours(contract: Contract, language: 'sl' | 'fr'): string {
  const stored = (contract.workHours || '').trim() || DELO_WORK_HOURS
  if (language === 'fr' && stored === DELO_WORK_HOURS) return DELO_WORK_HOURS_FR
  return stored
}

// Členi pogodbe o delu. Datum, kraj, ure in znesek pridejo s pogodbe.
// Slovensko ostane slovensko. Francosko prevede besedilo, ne zneska in ne datuma vrednosti.
export function buildDeloArticles(contract: Contract, language: 'sl' | 'fr' = 'sl'): ContractArticle[] {
  const french = language === 'fr'
  const start = (french ? formatDateFrLong(contract.startDate) : formatDateSl(contract.startDate)) || DELO_BLANK
  const place = (contract.workLocation || '').trim() || DELO_WORK_LOCATION
  const hours = deloHours(contract, language)
  const amount = formatMga(contract.salary || 0)
  const words = french ? mgaWordsFr(contract.salary || 0) : mgaWords(contract.salary || 0)
  if (french) {
    return [
      {
        num: '1',
        title: 'Objet du contrat',
        body:
          `Le travail est exécuté sur les ordres individuels de ${DELO_ORDER_GIVER}, qui fixe pour ${DELO_COMPANY_NAME} le type, l'étendue, la priorité et le mode du travail. La nature du travail est fixée selon les besoins. Le travailleur l'exécute avec soin et dans les délais.`,
      },
      {
        num: '2',
        title: 'Durée',
        body: `Le contrat prend effet le ${start} et dure jusqu'à révocation. Le travail commence le ${start}.`,
      },
      {
        num: '3',
        title: 'Lieu de travail',
        body: `Le lieu d'exécution du travail est ${place}.`,
      },
      {
        num: '4',
        title: 'Durée du travail',
        body: `La durée du travail est de ${hours}. L'horaire est fixé par ${DELO_ORDER_GIVER}.`,
      },
      {
        num: '5',
        title: 'Rémunération',
        body: `La rémunération est de ${amount} MGA (${words}), une fois par mois.`,
      },
      {
        num: '6',
        title: 'Nourriture',
        body: DELO_FOOD_FR,
      },
      {
        num: '7',
        title: 'Obligations du travailleur',
        body:
          `Le travailleur est tenu de suivre les instructions de ${DELO_ORDER_GIVER}, de travailler avec soin, de respecter l'horaire, de prendre soin du matériel, de l'hygiène et de la sécurité, de respecter les hôtes et le personnel, de signaler toute absence et de garder les données confidentielles.`,
      },
      {
        num: '8',
        title: "Obligations du donneur d'ordre",
        body: "L'entreprise assure des conditions de travail sûres et paie le montant mensuel.",
      },
      {
        num: '9',
        title: 'Fin du contrat',
        body:
          'Chaque partie peut résilier le contrat par écrit conformément à la législation de Madagascar. Le contrat peut aussi prendre fin par accord écrit. Ce qui est dû est alors réglé.',
      },
      {
        num: '10',
        title: 'Dispositions finales',
        body:
          'Les modifications du présent contrat sont conclues par écrit. La législation de Madagascar comble les lacunes. Le contrat est établi en deux exemplaires.',
      },
    ]
  }
  return [
    {
      num: '1',
      title: 'Predmet pogodbe',
      body:
        `Delo se opravlja po posameznih nalogih ${DELO_ORDER_GIVER_GEN}, ki za ${DELO_COMPANY_NAME} določa vrsto, obseg, prednost in način dela. Vrsta dela se določi po potrebi. Delavec delo opravi skrbno in pravočasno.`,
    },
    {
      num: '2',
      title: 'Trajanje',
      body: `Pogodba začne veljati ${start} in traja do preklica. Delo se začne ${start}.`,
    },
    {
      num: '3',
      title: 'Kraj dela',
      body: `Kraj opravljanja dela je ${place}.`,
    },
    {
      num: '4',
      title: 'Delovni čas',
      body: `Delovni čas je ${hours}. Razpored dela določa ${DELO_ORDER_GIVER}.`,
    },
    {
      num: '5',
      title: 'Plačilo',
      body: `Plačilo znaša ${amount} MGA (${words}) enkrat mesečno.`,
    },
    {
      num: '6',
      title: 'Prehrana',
      body: DELO_FOOD_SL,
    },
    {
      num: '7',
      title: 'Obveznosti delavca',
      body:
        `Delavec je dolžan upoštevati navodila ${DELO_ORDER_GIVER_GEN}, delati skrbno, spoštovati delovni čas, skrbeti za opremo, higieno in varnost, spoštovati goste in osebje, javiti odsotnost in varovati zaupne podatke.`,
    },
    {
      num: '8',
      title: 'Obveznosti naročnika',
      body: 'Podjetje zagotavlja varne pogoje dela in plačuje mesečni znesek.',
    },
    {
      num: '9',
      title: 'Prenehanje pogodbe',
      body:
        'Vsaka pogodbena stranka lahko pogodbo pisno odpove v skladu z zakonodajo Madagaskarja. Pogodba lahko preneha tudi s pisnim sporazumom. Ob prenehanju se poravna, kar je dolžno.',
    },
    {
      num: '10',
      title: 'Končne določbe',
      body:
        'Spremembe te pogodbe se sklenejo v pisni obliki. Vrzeli zapolnjuje zakonodaja Madagaskarja. Pogodba je sestavljena v dveh izvodih.',
    },
  ]
}

// Generira clene 1-17 po referencni pogodbi, s podatki iz pogodbe.
export function buildContractArticles(
  contract: Contract,
  company: CompanySettings | undefined,
): ContractArticle[] {
  if (isDeloContract(contract.contractType)) return buildDeloArticles(contract)
  const isCDD = contract.contractType === 'CDD'
  const job = contract.jobTitle || '—'
  const cat = contract.category || ''
  const idx = contract.index || ''
  const sb = contractSalaryBreakdown(contract.salary || 0)
  const lieu = company?.address || contract.workLocation || 'Nosy Komba, Madagascar'

  // Clen 3 (Durée) glede na tip pogodbe
  let dureeBody: string
  if (isCDD) {
    const debut = formatDateFr(contract.startDate)
    const fin = formatDateFr(contract.endDate)
    dureeBody =
      `Le présent contrat est conclu pour une durée déterminée` +
      (debut ? ` à compter du ${debut}` : '') +
      (fin ? ` jusqu'au ${fin}` : '') +
      `. Les parties auront réciproquement la possibilité de résilier le présent contrat avec un préavis d'un (1) mois.`
  } else if (contract.contractType === 'essai') {
    const debut = formatDateFr(contract.startDate)
    dureeBody =
      `Le présent contrat à l'essai est conclu` +
      (debut ? ` à compter du ${debut}` : '') +
      (contract.trialMonths > 0 ? ` pour une période d'essai de ${contract.trialMonths} mois` : '') +
      `, durant laquelle chacune des parties peut y mettre fin sans préavis ni indemnité.`
  } else {
    const debut = formatDateFr(contract.startDate)
    dureeBody =
      `Le présent contrat est conclu pour une durée indéterminée` +
      (debut ? ` à compter du ${debut}` : '') +
      `. Chacune des parties pourra y mettre fin moyennant le respect d'un préavis conforme au code du travail malgache.`
  }

  // Clen 4 (Rémunération)
  const remBody =
    `Le travailleur perçoit une rémunération de plein temps, à savoir :\n` +
    `— Salaire de base : ${fr(sb.gross)} Ar\n` +
    `— CNAPS : ${fr(sb.cnaps)} Ar\n` +
    `— OMINO : ${fr(sb.omino)} Ar\n` +
    `— IRSA : ${fr(sb.irsa)} Ar\n` +
    `Soit un salaire NET de « ${numberToFrenchWords(sb.net)} » (${fr(sb.net)} Ar).`

  const essaiBody =
    contract.trialMonths > 0
      ? `Le contrat prévoit une période d'essai de ${contract.trialMonths} mois, durant laquelle l'employeur peut évaluer les compétences, l'attitude et l'adéquation du salarié au poste.`
      : `Le contrat peut prévoir une période d'essai d'un à trois mois, durant laquelle l'employeur peut évaluer les compétences, l'attitude et l'adéquation du salarié au poste.`

  return [
    {
      num: '1er',
      title: 'Nature et objet du contrat',
      body:
        `Le présent contrat est régi par la loi n°2024-014 du 14/08/2024 portant Code du travail à Madagascar. Il a pour objet d'embaucher le travailleur au service de son employeur. Le travailleur fournit le service à son employeur et, en contrepartie, ce dernier lui verse une rémunération mensuelle déterminée par libre consentement des parties signataires.`,
    },
    {
      num: '2',
      title: 'Fonction',
      body:
        `Aux termes du présent contrat, le travailleur est recruté en qualité de « ${job} » et, à ce titre, il est chargé de toutes les tâches incombant à cette fonction. Il s'engage à avoir une attitude honorable et ne pouvant nuire à la bonne marche ou à la bonne réputation de son employeur.` +
        (cat ? ` Il est classé dans la catégorie professionnelle ${cat}${idx ? ` indice : ${idx}` : ''}.` : ''),
    },
    { num: '3', title: 'Durée', body: dureeBody },
    { num: '4', title: 'Rémunération', body: remBody },
    {
      num: '5',
      title: "Lieu d'emploi",
      body:
        `Dans l'accomplissement de sa fonction, le lieu d'emploi est fixé à « ${lieu} ». Cependant, l'employeur pourra affecter le travailleur, d'une manière durable ou temporaire, à un autre lieu de travail, sous réserve de respecter les dispositions légales et réglementaires en vigueur.`,
    },
    {
      num: '6',
      title: 'Congé',
      body:
        `L'employé a droit au congé payé à raison de 2,5 jours par mois calendaire de service effectif. Le droit se prescrit par 3 ans. Il appartient à l'employeur de planifier le départ en congé en début d'année, pour éviter le cumul de reliquats.`,
    },
    {
      num: '7',
      title: 'Sécurité sociale et Centre médical',
      body:
        `Pour la couverture contre les risques sociaux qui pourraient survenir durant l'exécution du présent contrat, l'employeur s'engage à affilier le travailleur à la Caisse Nationale de Prévoyance Sociale (CNaPS) et à l'Organisation Médicale Interentreprises de Nosy-Be (OMINO).`,
    },
    {
      num: '8',
      title: 'Concurrence déloyale',
      body:
        `Le travailleur ne doit pas exercer une activité professionnelle susceptible de nuire ou de porter atteinte, directement ou indirectement, au bon fonctionnement de l'entreprise pendant l'exécution du présent contrat.`,
    },
    {
      num: '9',
      title: 'Résiliation',
      body:
        `Ce contrat peut être rompu à l'initiative de l'une des parties pour des motifs professionnels réels, sérieux et légitimes. Par cette rupture, aucune des parties ne peut prétendre à un droit à des indemnités liées au licenciement, sous réserve de l'article 57 du Code du travail.`,
    },
    {
      num: '10',
      title: 'Différends',
      body:
        `L'Inspection du travail est seule compétente pour régler les litiges survenus au cours de l'exécution du présent contrat. En application de l'article 264 du Code du travail malgache, pour tout litige découlant de la rupture du contrat de travail, chaque partie peut porter son action soit devant l'inspecteur du travail, soit devant le tribunal du travail du ressort.`,
    },
    {
      num: '11',
      title: 'Discipline et respect des consignes',
      body:
        `Le salarié est tenu de suivre les instructions de l'employeur, de la direction et des supérieurs hiérarchiques, et d'effectuer son travail conformément aux procédures et à l'organisation internes de l'entreprise. Toute modification non autorisée des méthodes, horaires ou procédures de travail, sans accord préalable, est interdite. Le non-respect répété des consignes constitue une faute grave.`,
    },
    { num: '12', title: "Période d'essai", body: essaiBody },
    {
      num: '13',
      title: 'Rupture du contrat pour faute grave',
      body:
        `L'employeur peut rompre le contrat sans préavis en cas de faute grave, notamment en cas de vol, de comportement violent, d'insultes envers les clients ou les employés, de travail sous l'influence de l'alcool ou de stupéfiants, de dommages intentionnels, d'insubordination répétée ou d'absences injustifiées.\n\nRespect du règlement intérieur : l'employé est tenu de respecter l'ensemble du règlement intérieur, des instructions et des règles d'organisation de l'entreprise, notamment celles relatives à l'hygiène, aux relations avec la clientèle, à la sécurité et à l'organisation du travail. L'employeur se réserve le droit de modifier ou de mettre à jour le règlement intérieur en cas de besoin.`,
    },
    {
      num: '14',
      title: 'Confidentialité',
      body:
        `L'employé s'engage à ne divulguer à des tiers aucune information commerciale, aucun tarif, aucune information relative aux clients, aucune procédure interne ni aucune autre information confidentielle de l'entreprise sans l'autorisation de l'employeur.`,
    },
    {
      num: '15',
      title: "Réputation de l'entreprise et médias sociaux",
      body:
        `L'employé s'engage à ne publier ni diffuser aucun contenu susceptible de nuire à la réputation de l'entreprise ou de ses clients, en particulier via les médias sociaux, les applications de messagerie ou tout autre canal public. Il est interdit de photographier ou de filmer les clients sans leur autorisation.`,
    },
    {
      num: '16',
      title: 'Horaires et organisation du travail',
      body:
        `Les horaires de travail, les roulements et les plannings seront adaptés aux besoins de l'entreprise et de l'exploitation de l'hôtel. L'employé accepte de travailler les week-ends, les jours fériés et selon des roulements différents en fonction des besoins opérationnels.`,
    },
    {
      num: '17',
      title: 'Responsabilité en cas de dommages',
      body:
        `L'employé est responsable des dommages causés intentionnellement ou par négligence grave, notamment la perte de matériel, de clés ou les dommages causés aux biens de l'entreprise.\n\nAvertissements écrits : en cas de manquement aux obligations professionnelles ou au règlement intérieur, l'employeur peut adresser un avertissement écrit au salarié. Les infractions répétées ou les avertissements écrits multiples peuvent constituer un motif de rupture du contrat de travail.`,
    },
  ]
}
