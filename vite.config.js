import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// ---------------------------------------------------------------------------
// Optional Wispr Flow API proxy.
//
// The browser never sees WISPR_API_KEY. It posts 16 kHz WAV audio (base64) to
// /api/transcribe on this same server, and this middleware forwards it to the
// Wispr Flow REST API with the key from .env. If no key is set, the endpoint
// answers 501 and the app keeps working with the built-in browser voice engine
// and the Wispr Flow dictation box. A fresh clone therefore runs with no keys.
// ---------------------------------------------------------------------------

const WISPR_URL = 'https://platform-api.wisprflow.ai/api/v1/dash/api'

// Words that help the transcriber with this domain.
const DOMAIN_WORDS = [
  'Kolar', 'Chikkaballapur', 'Yeshwanthpur', 'Bengaluru', 'mandi', 'quintal',
  'tamatar', 'pyaz', 'aloo', 'KVK', 'bhaav', 'KisanSaathi',
]

function readBody(req, limit = 40 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > limit) {
        reject(new Error('Request too large'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function send(res, status, obj) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(obj))
}

function wisprProxy(env) {
  const key = (env.WISPR_API_KEY || '').trim()

  const handler = async (req, res, next) => {
    const url = (req.url || '').split('?')[0]

    if (url === '/api/health' && req.method === 'GET') {
      return send(res, 200, { ok: true, wispr: Boolean(key) })
    }

    if (url === '/api/transcribe' && req.method === 'POST') {
      if (!key) {
        return send(res, 501, {
          error: 'WISPR_API_KEY is not set. Copy .env.example to .env and add your key, then restart.',
        })
      }
      try {
        const body = JSON.parse(await readBody(req))
        if (!body.audio || typeof body.audio !== 'string') {
          return send(res, 400, { error: 'Missing base64 audio' })
        }
        const language = Array.isArray(body.language) ? body.language.slice(0, 5) : []
        const upstream = await fetch(WISPR_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            audio: body.audio,
            language,
            context: {
              app: { type: 'other' },
              dictionary_context: DOMAIN_WORDS,
              textbox_contents: { before_text: '', selected_text: '', after_text: '' },
            },
          }),
          signal: AbortSignal.timeout(25000),
        })
        const text = await upstream.text()
        let data
        try {
          data = JSON.parse(text)
        } catch {
          data = { detail: text.slice(0, 200) }
        }
        if (!upstream.ok) {
          return send(res, upstream.status === 401 ? 401 : 502, {
            error: data.detail || `Wispr Flow returned ${upstream.status}`,
          })
        }
        return send(res, 200, { text: data.text || '', detected_language: data.detected_language || null })
      } catch (err) {
        return send(res, 502, { error: String(err?.message || err) })
      }
    }

    next()
  }

  return {
    name: 'kisansaathi-wispr-proxy',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

export default defineConfig(({ mode }) => {
  // Loaded server-side only. Variables without the VITE_ prefix are NOT exposed to the browser.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), wisprProxy(env)],
    test: {
      environment: 'node',
      include: ['src/**/*.test.js'],
    },
  }
})
