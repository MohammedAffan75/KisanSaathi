import { describe, it, expect } from 'vitest'
import { parseUtterance, yesNo, colorOf, normalize } from './parser.js'
import { rank, latest, weekChange } from './mandi.js'
import { handleUtterance, initialDialog } from './dialog.js'

const settings = (over = {}) => ({ lang: 'hi', home: 'kolar', confirm: true, costPerQuintalKm: 1.5, ...over })

// Feed several utterances through the dialog and return every reply.
function converse(lines, opts = {}) {
  let state = initialDialog()
  const replies = []
  for (const line of lines) {
    const [text, meta] = Array.isArray(line) ? line : [line, {}]
    const out = handleUtterance(state, text, settings(opts), meta)
    state = out.state
    replies.push(out.reply)
  }
  return { replies, state }
}

describe('parser', () => {
  it('understands Hinglish where-to-sell', () => {
    const p = parseUtterance('Mera tamatar Kolar mein kahan bechun?')
    expect(p.intent).toBe('where_to_sell')
    expect(p.crop.id).toBe('tomato')
    expect(p.place.id).toBe('kolar')
    expect(p.lang).toBe('hi')
  })

  it('understands Kannada script price question', () => {
    const p = parseUtterance('ಕೋಲಾರ ಮಂಡಿಯಲ್ಲಿ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು')
    expect(p.intent).toBe('price')
    expect(p.crop.id).toBe('tomato')
    expect(p.place.id).toBe('kolar')
    expect(p.lang).toBe('kn')
  })

  it('understands Devanagari Hindi', () => {
    const p = parseUtterance('कोलार मंडी में प्याज का भाव क्या है')
    expect(p.intent).toBe('price')
    expect(p.crop.id).toBe('onion')
    expect(p.place.id).toBe('kolar')
    expect(p.lang).toBe('hi')
  })

  it('understands plain English', () => {
    const p = parseUtterance('What is the potato price in Bangalore today?')
    expect(p.intent).toBe('price')
    expect(p.crop.id).toBe('potato')
    expect(p.place.id).toBe('bengaluru')
    expect(p.lang).toBe('en')
  })

  it('treats a price word as stronger than a weak sell word', () => {
    expect(parseUtterance('tamatar bechne ka bhaav').intent).toBe('price')
    expect(parseUtterance('where should I sell tomatoes').intent).toBe('where_to_sell')
  })

  it('flags a misheard place name as fuzzy', () => {
    const p = parseUtterance('tomato price in colour')
    expect(p.place.id).toBe('kolar')
    const q = parseUtterance('tomato price koolar')
    expect(q.place.id).toBe('kolar')
    expect(q.place.fuzzy).toBe(true)
  })

  it('detects leaf problems', () => {
    const p = parseUtterance('Mere tamatar ke patton pe daag aa rahe hain')
    expect(p.intent).toBe('diagnose')
    expect(p.crop.id).toBe('tomato')
    expect(p.symptoms).toContain('spots')
  })

  it('does not treat "damage" or "rather" as a price word', () => {
    expect(parseUtterance('rather damage').intent).toBe(null)
  })

  it('reads yes / no in three languages, negation wins', () => {
    expect(yesNo(normalize('haan sahi hai'))).toBe('yes')
    expect(yesNo(normalize('ಹೌದು'))).toBe('yes')
    expect(yesNo(normalize('नहीं'))).toBe('no')
    expect(yesNo(normalize('ಇಲ್ಲ'))).toBe('no')
    expect(yesNo(normalize('haan nahi'))).toBe('no')
    expect(yesNo(normalize('maybe tomorrow'))).toBe(null)
  })

  it('reads spot colours', () => {
    expect(colorOf(normalize('kaale daag'))).toBe('black')
    expect(colorOf(normalize('peele patte'))).toBe('yellow')
    expect(colorOf(normalize('pata nahi'))).toBe(null)
  })
})

describe('mandi logic', () => {
  it('ranks by net price after transport', () => {
    const rows = rank('tomato', 'kolar')
    expect(rows[0].mandi).toBe('bengaluru')
    expect(rows[0].net).toBe(2100 - Math.round(68 * 1.5))
    expect(rows.find((r) => r.mandi === 'kolar').transport).toBe(0)
  })

  it('prefers the nearby market when transport is expensive', () => {
    const rows = rank('tomato', 'kolar', { costPerQuintalKm: 10 })
    expect(rows[0].mandi).toBe('kolar')
  })

  it('reports latest price and weekly change', () => {
    expect(latest('tomato', 'kolar').modal).toBe(1850)
    expect(weekChange('tomato', 'kolar')).toBeGreaterThan(10)
  })
})

describe('dialog', () => {
  it('confirm-by-voice then answer: where to sell', () => {
    const { replies } = converse(['Mera tamatar Kolar mein kahan bechun?', 'haan'])
    expect(replies[0].card.type).toBe('confirm')
    expect(replies[0].expectsAnswer).toBe(true)
    expect(replies[1].card.type).toBe('ranking')
    expect(replies[1].card.rows[0].mandi).toBe('bengaluru')
    expect(replies[1].lang).toBe('hi')
    expect(replies[1].expectsAnswer).toBe(false)
  })

  it('answers in Kannada when the farmer speaks Kannada', () => {
    const { replies } = converse(['ಕೋಲಾರ ಮಂಡಿಯಲ್ಲಿ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು', 'ಹೌದು'])
    expect(replies[1].lang).toBe('kn')
    expect(replies[1].card.type).toBe('price')
    expect(replies[1].text).toContain('1850')
  })

  it('skips confirmation when the setting is off and the engine is confident', () => {
    const { replies } = converse(['tomato price in Kolar today'], { confirm: false })
    expect(replies[0].card.type).toBe('price')
  })

  it('still confirms when recognition confidence is low', () => {
    const { replies } = converse([['tomato price in Kolar', { confidence: 0.4 }]], { confirm: false })
    expect(replies[0].card.type).toBe('confirm')
  })

  it('confirms a fuzzy place and recovers after "no"', () => {
    const { replies } = converse(['tomato price in colour', 'no', 'tomato price in Kolar', 'yes'])
    expect(replies[0].card.type).toBe('confirm')
    expect(replies[1].text.toLowerCase()).toContain('again')
    expect(replies[3].card.type).toBe('price')
  })

  it('asks for the crop when missing, then answers', () => {
    const { replies } = converse(['bhaav batao', 'pyaz', 'haan'])
    expect(replies[0].choices.length).toBe(3)
    expect(replies[1].card.type).toBe('confirm')
    expect(replies[2].card.cropId).toBe('onion')
  })

  it('handles noise: retry once, then offer buttons', () => {
    const { replies } = converse(['', 'mmm hmm'])
    expect(replies[0].card.type).toBe('retry')
    expect(replies[1].card.type).toBe('help')
    expect(replies[1].choices.length).toBe(3)
  })

  it('runs the leaf-problem flow with a rain follow-up', () => {
    const { replies } = converse(['Mere tamatar ke patton pe daag aa rahe hain', 'kaale', 'haan baarish hui'])
    expect(replies[0].text).toContain('काले')
    expect(replies[1].expectsAnswer).toBe(true)
    expect(replies[2].card.key).toBe('late_blight')
    expect(replies[2].text).toContain('1800 180 1551')
  })

  it('gives early-blight guidance without rain, and never states a pesticide dose', () => {
    const { replies } = converse(['tomato leaves have spots', 'black spots', 'no'])
    expect(replies[2].card.key).toBe('early_blight')
    expect(replies[2].text.toLowerCase()).toContain('kvk')
    expect(replies[2].text).not.toMatch(/\bml\b|\bgm\b|\bgram/i)
  })

  it('only gives leaf guidance for tomato', () => {
    const { replies } = converse(['onion leaves have spots'])
    expect(replies[0].card.key).toBe('unknown')
  })
})
