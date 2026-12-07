import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DELO_FOOD_FR,
  DELO_FOOD_SL,
  buildDeloArticles,
  deloBirthLine,
  deloBlank,
  deloRepresentative,
  formatMga,
  mgaWords,
  numberToFrench,
  numberToSlovenian,
  type Contract,
} from './contracts.ts'

function kd(): Contract {
  return {
    id: 'contract-kd',
    contractNumber: 'KC-SARL-2026-001',
    staffId: 'staff-kd',
    staffName: 'KD',
    company: 'sarl',
    contractType: 'delo',
    jobTitle: '',
    category: '',
    index: '',
    startDate: '2026-12-07',
    endDate: null,
    trialMonths: 0,
    salary: 700000,
    workLocation: 'Komba Cabana, Nosy Komba, Madagascar',
    workHours: '8 ur na dan, 40 ur na teden',
    language: 'sl',
    status: 'active',
    snapshot: {
      staffName: 'KD',
      dateOfBirth: null,
      placeOfBirth: '',
      documentNumber: '',
      address: '',
    },
    notes: '',
    signedAt: '2026-12-07',
    createdAt: '2026-12-06T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
  }
}

describe('pogodba o delu', () => {
  it('writes 700.000 as sedemsto tisoč malgaških ariarijev', () => {
    assert.equal(formatMga(700000), '700.000')
    assert.equal(numberToSlovenian(700000), 'sedemsto tisoč')
    assert.equal(mgaWords(700000), 'sedemsto tisoč malgaških ariarijev')
  })

  it('keeps KD’s terms and leaves identity blank', () => {
    const articles = buildDeloArticles(kd())
    assert.equal(articles.length, 10)
    assert.match(articles[0].body, /posameznih nalogih Boruta Retelja/)
    assert.match(articles[0].body, /vrsto, obseg, prednost in način/)
    assert.match(articles[0].body, /skrbno in pravočasno/)
    assert.match(articles[1].body, /7\. december 2026/)
    assert.match(articles[1].body, /traja do preklica/)
    assert.match(articles[2].body, /Komba Cabana, Nosy Komba, Madagascar/)
    assert.match(articles[3].body, /8 ur na dan, 40 ur na teden/)
    assert.match(articles[3].body, /Razpored dela določa Borut Retelj/)
    assert.equal(
      articles[4].body,
      'Plačilo znaša 700.000 MGA (sedemsto tisoč malgaških ariarijev) enkrat mesečno.',
    )
    assert.equal(articles[5].body, DELO_FOOD_SL)
    assert.equal(articles[5].body, 'Delavec si hrano plača sam. Nadomestilo je všteto v plačilo.')
    assert.match(articles[6].body, /zaupne podatke/)
    assert.match(articles[7].body, /varne pogoje/)
    assert.match(articles[8].body, /zakonodajo Madagaskarja/)
    assert.match(articles[8].body, /pisnim sporazumom/)
    assert.match(articles[9].body, /dveh izvodih/)
    assert.equal(deloBirthLine(kd().snapshot), '______________________________')
  })

  it('prints stored company lines and leaves a missing field blank', () => {
    assert.equal(deloBlank('Villa MADINA I'), 'Villa MADINA I')
    assert.equal(deloBlank(''), '______________________________')
    assert.equal(deloBlank(null), '______________________________')
    assert.equal(
      deloRepresentative({ repName: 'Borut RETELJ', repTitle: 'Gérant' }),
      'Borut RETELJ, Gérant',
    )
    assert.equal(deloRepresentative({ repName: '', repTitle: '' }), '______________________________')
    assert.equal(deloRepresentative(null), '______________________________')
  })

  it('writes the French contract with the same pay and the matching food line', () => {
    const articles = buildDeloArticles(kd(), 'fr')
    assert.equal(numberToFrench(700000), 'sept cent mille')
    assert.equal(articles[5].body, DELO_FOOD_FR)
    assert.equal(articles[5].body, "Le travailleur paie sa nourriture lui-même. L'indemnité est comprise dans la rémunération.")
    assert.match(articles[4].body, /700\.000 MGA/)
    assert.match(articles[1].body, /7 décembre 2026/)
    assert.doesNotMatch(articles[5].body, /Nadomestila za prehrano ni/)
    assert.equal(buildDeloArticles(kd())[5].body, DELO_FOOD_SL)
  })
})
