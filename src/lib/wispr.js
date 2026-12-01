// Client side of the OPTIONAL Wispr Flow API engine.
//
// Flow of data:  microphone -> 16 kHz mono WAV (base64) -> POST /api/transcribe on THIS server
//                -> server adds WISPR_API_KEY and calls the Wispr Flow REST API -> text.
// The API key never reaches the browser. See vite.config.js for the server side.
//
// If the key is not configured, /api/health says so and the UI disables this engine.

export async function getHealth() {
  try {
    const r = await fetch('/api/health')
    if (!r.ok) return { wispr: false }
    return await r.json()
  } catch {
    return { wispr: false }
  }
}

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result.split(',')[1])
      else reject(new Error('Could not encode audio'))
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

// Decode whatever the browser recorded (webm/mp4) and re-encode as 16 kHz mono PCM16 WAV,
// the format the Wispr Flow REST API expects.
async function toWav16k(blob) {
  const ctx = new AudioContext()
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
  await ctx.close()

  const targetRate = 16000
  const length = Math.max(1, Math.floor(decoded.length * (targetRate / decoded.sampleRate)))
  const offline = new OfflineAudioContext(1, length, targetRate)
  const src = offline.createBufferSource()
  src.buffer = decoded
  src.connect(offline.destination)
  src.start(0)
  const rendered = await offline.startRendering()

  const samples = rendered.getChannelData(0)
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const str = (off, s) => [...s].forEach((c, i) => view.setUint8(off + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, targetRate, true)
  view.setUint32(28, targetRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  str(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([view], { type: 'audio/wav' })
}

// Record until the farmer stops talking (silence after speech) or maxMs.
// Noise handling: we ask the browser for echo cancellation + noise suppression + auto gain.
export async function startWisprRecording({ onLevel, maxMs = 15000, silenceMs = 1600 } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })
  const rec = new MediaRecorder(stream)
  const chunks = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)

  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const buf = new Uint8Array(analyser.fftSize)

  const startedAt = performance.now()
  let heardSpeech = false
  let lastLoud = startedAt
  let stopped = false
  const LOUD = 0.025

  function stop() {
    if (stopped) return
    stopped = true
    if (rec.state !== 'inactive') rec.stop()
  }

  const tick = () => {
    if (stopped) return
    analyser.getByteTimeDomainData(buf)
    let sum = 0
    for (const v of buf) {
      const x = (v - 128) / 128
      sum += x * x
    }
    const rms = Math.sqrt(sum / buf.length)
    onLevel?.(rms)
    const now = performance.now()
    if (rms > LOUD) {
      heardSpeech = true
      lastLoud = now
    }
    if ((heardSpeech && now - lastLoud > silenceMs) || now - startedAt > maxMs) return stop()
    requestAnimationFrame(tick)
  }

  const done = new Promise((resolve, reject) => {
    rec.onstop = async () => {
      try {
        stream.getTracks().forEach((t) => t.stop())
        await ctx.close()
        if (!heardSpeech) return resolve({ heardSpeech: false, base64: '', durationMs: 0 })
        const wav = await toWav16k(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
        resolve({ heardSpeech: true, base64: await blobToBase64(wav), durationMs: performance.now() - startedAt })
      } catch (e) {
        reject(e)
      }
    }
  })

  rec.start()
  requestAnimationFrame(tick)
  return { stop, done }
}

export async function transcribeViaProxy(base64, languages = []) {
  const r = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audio: base64, language: languages }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || `HTTP ${r.status}`), { status: r.status })
  return data // { text, detected_language }
}
