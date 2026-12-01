import React, { useCallback, useEffect, useRef, useState } from 'react'
import MicButton from './components/MicButton.jsx'
import ReplyCard from './components/ReplyCard.jsx'
import Settings from './components/Settings.jsx'
import DebugPanel from './components/DebugPanel.jsx'
import { handleUtterance, initialDialog } from './lib/dialog.js'
import { SCENARIOS } from './lib/scenarios.js'
import { startRecognition, speak, stopSpeaking, sttSupported, ttsSupported } from './lib/speech.js'
import { getHealth, startWisprRecording, transcribeViaProxy } from './lib/wispr.js'

const STORAGE_KEY = 'kisansaathi.settings.v1'
const DEFAULTS = {
  lang: 'hi',
  engine: 'browser',
  home: 'kolar',
  costPerQuintalKm: 1.5,
  confirm: true,
  speak: true,
  handsFree: false,
  autoSend: true,
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let nextId = 1
const uid = () => nextId++

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [health, setHealth] = useState({ wispr: false })
  const [status, setStatus] = useState('idle') // idle | listening | thinking | speaking
  const [level, setLevel] = useState(0)
  const [interim, setInterim] = useState('')
  const [turns, setTurns] = useState([])
  const [debug, setDebug] = useState([])
  const [notice, setNotice] = useState('')
  const [typed, setTyped] = useState('')

  const sttOk = sttSupported()
  const dialogRef = useRef(initialDialog())
  const settingsRef = useRef(settings)
  const sessionRef = useRef(0) // bumped to cancel anything in flight
  const recRef = useRef(null)
  const typedTimer = useRef(null)
  const bottomRef = useRef(null)
  settingsRef.current = settings

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch { /* storage can be blocked; the app still works */ }
  }, [settings])

  useEffect(() => {
    getHealth().then(setHealth)
  }, [])

  // If the saved engine is not usable here, fall back to one that is.
  useEffect(() => {
    if (settings.engine === 'wispr' && !health.wispr) setSettings((s) => ({ ...s, engine: sttOk ? 'browser' : 'wispr' }))
    if (settings.engine === 'browser' && !sttOk && health.wispr) setSettings((s) => ({ ...s, engine: 'wispr' }))
  }, [health.wispr, sttOk, settings.engine])

  // Scroll so the TOP of the newest answer is visible (the pinned mic bar sits below it).
  useEffect(() => {
    const replies = bottomRef.current?.parentElement?.querySelectorAll('.reply')
    const last = replies?.[replies.length - 1]
    last?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [turns])

  // ---- core: one utterance in, one reply out (same path for every input method) ----
  const process = useCallback(
    async (text, meta = {}, source = 'voice') => {
      const session = ++sessionRef.current
      const cfg = settingsRef.current
      setNotice('')
      setInterim('')
      setStatus('thinking')

      const { state, reply, log } = handleUtterance(dialogRef.current, text, cfg, meta)
      dialogRef.current = state

      setTurns((t) => [
        ...t,
        ...(text ? [{ id: uid(), who: 'you', text, source }] : [{ id: uid(), who: 'you', text: '…', source, silent: true }]),
        { id: uid(), who: 'app', reply },
      ])
      setDebug((d) => [{ heard: text, source, engineConfidence: meta.confidence ?? null, ...log, reply: reply.text }, ...d].slice(0, 12))

      if (!cfg.speak) {
        setStatus('idle')
        return
      }
      setStatus('speaking')
      const result = await speak(reply.text, reply.lang)
      if (sessionRef.current !== session) return // interrupted
      if (!result.ok && result.reason === 'no-voice') {
        setNotice(`This device has no ${reply.lang === 'kn' ? 'Kannada' : 'Hindi'} voice installed, so the answer is shown as text. Install a voice in your device's text-to-speech settings.`)
      }
      setStatus('idle')
      if (cfg.handsFree && reply.expectsAnswer) listen()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const finishListening = useCallback(
    (res) => {
      recRef.current = null
      setLevel(0)
      if (res.error === 'not-allowed' || res.error === 'service-not-allowed') {
        setStatus('idle')
        setNotice('Microphone permission is blocked. Allow the microphone for this site, or type below.')
        return
      }
      if (res.error === 'network') {
        setStatus('idle')
        setNotice('The browser speech service needs internet. You can type below, or use the buttons.')
        return
      }
      if (res.error === 'language-not-supported') {
        setStatus('idle')
        setNotice('This browser cannot listen in that language. Try another language chip, or use Wispr Flow.')
        return
      }
      if (res.error === 'aborted') {
        setStatus('idle')
        return
      }
      // no-speech or an empty transcript is exactly the "noise" case: the dialog retries.
      process(res.text, { confidence: res.confidence })
    },
    [process],
  )

  const listen = useCallback(async () => {
    const cfg = settingsRef.current
    stopSpeaking()
    sessionRef.current++
    setNotice('')
    setInterim('')

    if (cfg.engine === 'wispr') {
      try {
        setStatus('listening')
        const session = await startWisprRecording({ onLevel: setLevel })
        recRef.current = session
        const audio = await session.done
        recRef.current = null
        setLevel(0)
        if (!audio.heardSpeech) return process('', { confidence: 0 })
        setStatus('thinking')
        const hint = cfg.lang === 'en' ? ['en'] : cfg.lang === 'hi' ? ['hi'] : []
        const out = await transcribeViaProxy(audio.base64, hint)
        return process((out.text || '').trim(), { confidence: 0.9 })
      } catch (err) {
        recRef.current = null
        setLevel(0)
        setStatus('idle')
        setNotice(
          err?.name === 'NotAllowedError'
            ? 'Microphone permission is blocked. Allow the microphone for this site, or type below.'
            : `Wispr Flow voice engine problem: ${err.message}. Try the browser engine in Settings, or type below.`,
        )
        return
      }
    }

    if (!sttSupported()) {
      setStatus('idle')
      setNotice('This browser has no built-in speech recognition. Use Chrome on Android or desktop, or type below.')
      return
    }
    setStatus('listening')
    recRef.current = startRecognition({
      lang: cfg.lang,
      onInterim: setInterim,
      onEnd: finishListening,
    })
  }, [finishListening, process])

  const onMic = () => {
    if (status === 'listening') {
      recRef.current?.stop()
      return
    }
    if (status === 'speaking') {
      stopSpeaking()
      sessionRef.current++
      setStatus('idle')
      return
    }
    listen()
  }

  const say = (text, meta, source) => {
    recRef.current?.abort?.()
    stopSpeaking()
    process(text, meta, source)
  }

  const repeat = () => {
    const last = [...turns].reverse().find((t) => t.who === 'app')
    if (!last) return
    sessionRef.current++
    setStatus('speaking')
    speak(last.reply.text, last.reply.lang).then(() => setStatus('idle'))
  }

  const submitTyped = (value = typed) => {
    const v = value.trim()
    if (!v) return
    clearTimeout(typedTimer.current)
    setTyped('')
    say(v, { confidence: 1 }, 'typed')
  }

  // The Wispr Flow desktop/mobile app types what you say straight into this box. With
  // "auto-send" on, we answer a moment after the text stops changing.
  const onTypedChange = (e) => {
    const v = e.target.value
    setTyped(v)
    clearTimeout(typedTimer.current)
    if (settingsRef.current.autoSend && v.trim().split(/\s+/).length >= 2) {
      typedTimer.current = setTimeout(() => submitTyped(v), 1800)
    }
  }

  const latestApp = [...turns].reverse().find((t) => t.who === 'app')

  return (
    <div className="app">
      <header className="top">
        <h1>
          KisanSaathi <span className="tag">किसान साथी · ಕಿಸಾನ್ ಸಾಥಿ</span>
        </h1>
        <p className="sub">Ask by voice: price, where to sell, leaf problems. Hindi · ಕನ್ನಡ · English</p>
      </header>

      <main className="stage">
        {turns.length === 0 && (
          <section className="intro card">
            <p className="intro-line">Tap the big button and speak, for example:</p>
            <ul>
              <li lang="hi">“मेरा टमाटर कोलार में कहाँ बेचूं?”</li>
              <li lang="kn">“ಕೋಲಾರ ಮಂಡಿಯಲ್ಲಿ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು?”</li>
              <li>“Mere tamatar ke patton pe daag aa rahe hain”</li>
            </ul>
            <p className="hint">
              Prices are <strong>sample data</strong> in this prototype. No sign-in. Nothing is stored except your settings.
            </p>
          </section>
        )}

        <div className="turns">
          {turns.map((t) =>
            t.who === 'you' ? (
              <div key={t.id} className={`you ${t.silent ? 'silent' : ''}`}>
                <span className="src">{t.source === 'typed' ? '⌨' : '🎤'}</span> {t.silent ? '(nothing heard)' : t.text}
              </div>
            ) : (
              <ReplyCard
                key={t.id}
                reply={t.reply}
                isLatest={latestApp && latestApp.id === t.id}
                onChoose={(text) => say(text, { confidence: 1 }, 'button')}
                onRepeat={repeat}
              />
            ),
          )}
          <div ref={bottomRef} />
        </div>

        <div className="demos" role="group" aria-label="Demo phrases">
          <span className="demos-label">Try:</span>
          {SCENARIOS.map((s) => (
            <button key={s.id} type="button" className="demo" onClick={() => say(s.text, { confidence: s.confidence ?? 1 }, 'demo')}>
              {s.label}
            </button>
          ))}
        </div>

        <Settings settings={settings} onChange={setSettings} health={health} sttOk={sttOk} />
        <DebugPanel entries={debug} />
      </main>

      <footer className="dock">
        {interim && <p className="interim" aria-live="polite">{interim}</p>}
        {notice && <p className="notice" role="alert">{notice}</p>}
        {!ttsSupported() && <p className="notice">This browser cannot speak answers aloud. They are shown as text.</p>}

        <MicButton status={status} level={level} onClick={onMic} compact={turns.length > 0} />

        <form
          className="typed"
          onSubmit={(e) => {
            e.preventDefault()
            submitTyped()
          }}
        >
          <input
            value={typed}
            onChange={onTypedChange}
            placeholder="Or type / dictate (Wispr Flow)"
            aria-label="Type or dictate with Wispr Flow"
            enterKeyHint="send"
            autoComplete="off"
          />
          <button type="submit" disabled={!typed.trim()}>Send</button>
        </form>
      </footer>
    </div>
  )
}
