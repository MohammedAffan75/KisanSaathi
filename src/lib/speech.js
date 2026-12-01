// Browser speech: recognition (speech to text) and synthesis (text to speech).
// Both are built into Chrome/Edge/Android Chrome and need no API key.

export const LANG_CODES = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' }
export const LANG_NAMES = { en: 'English', hi: 'Hindi', kn: 'Kannada' }

export const sttSupported = () =>
  typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

// Listen once. Calls onEnd({ text, confidence, error }) exactly once when the browser stops listening.
// The browser needs ONE language per session, so the language chip decides it.
export function startRecognition({ lang, onInterim, onEnd }) {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  const rec = new Ctor()
  rec.lang = LANG_CODES[lang] || 'hi-IN'
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 3

  let text = ''
  let confidence = 1
  let error = null
  let ended = false

  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) {
        text += r[0].transcript
        // Some engines report 0 when they simply do not know: treat that as "unsure but usable".
        confidence = r[0].confidence > 0 ? r[0].confidence : 0.9
      } else {
        interim += r[0].transcript
      }
    }
    if (interim) onInterim?.(interim)
  }
  rec.onerror = (e) => {
    error = e.error || 'error'
  }
  rec.onend = () => {
    if (ended) return
    ended = true
    onEnd?.({ text: text.trim(), confidence, error })
  }

  try {
    rec.start()
  } catch (e) {
    ended = true
    onEnd?.({ text: '', confidence: 0, error: 'start-failed' })
  }
  return {
    stop: () => {
      try { rec.stop() } catch { /* already stopped */ }
    },
    abort: () => {
      try { rec.abort() } catch { /* already stopped */ }
    },
  }
}

let voices = []
function loadVoices() {
  if (!ttsSupported()) return []
  voices = window.speechSynthesis.getVoices() || []
  return voices
}
if (ttsSupported()) {
  loadVoices()
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
}

export function findVoice(lang) {
  const code = (LANG_CODES[lang] || '').toLowerCase()
  const all = loadVoices()
  const norm = (v) => (v.lang || '').replace('_', '-').toLowerCase()
  return all.find((v) => norm(v) === code) || all.find((v) => norm(v).startsWith(lang)) || null
}

// Speak a reply. Resolves { ok, reason }. If this device has no voice for Hindi/Kannada,
// we do NOT fall back to a wrong-language voice (it would garble the words): the UI shows the text instead.
export function speak(text, lang) {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve({ ok: false, reason: 'unsupported' })
    const synth = window.speechSynthesis
    const voice = findVoice(lang)
    const haveAnyVoices = loadVoices().length > 0
    if (!voice && lang !== 'en' && haveAnyVoices) return resolve({ ok: false, reason: 'no-voice' })

    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = LANG_CODES[lang] || 'hi-IN'
    if (voice) u.voice = voice
    u.rate = 0.92
    u.onend = () => resolve({ ok: true })
    u.onerror = () => resolve({ ok: false, reason: 'error' })
    synth.speak(u)
  })
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel()
}
