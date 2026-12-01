# KisanSaathi · किसान साथी · ಕಿಸಾನ್ ಸಾಥಿ

A voice-first assistant that tells a small farmer **today's mandi price** and **where to sell**, by voice, in Hindi, Kannada or English (including mixed speech like "Mera tamatar Kolar mein kahan bechun?").

Built for the Scaler × Wispr Flow hackathon, Round 2. Theme: **Livelihoods and small business**.

**Core flow (works end to end):** speak → understand → read back what was heard ("Is that right?") → answer by voice and on screen, with the data date.

## Run it (no keys needed)

```bash
npm install
npm run dev
```

Open the printed URL in **Chrome** (desktop or Android). Allow the microphone, tap the big button, speak.
Voice recognition and answers use the browser's built-in speech, so no API key is required.

```bash
npm test          # 23 unit tests: parser, mandi ranking, dialog
npm run build && npm start   # production build, served on :4173
```

On a phone, open the dev URL over your LAN (Vite prints it), or use the deployed link. Microphone access needs `https://` or `localhost`.

## Wispr Flow integration

Two ways, both live in the app:

1. **Wispr Flow API as the voice engine** (Settings → Voice engine → "Wispr Flow API").
   The browser records audio, converts it to 16 kHz mono WAV, and posts it to `/api/transcribe` on the local server.
   The server adds your key and calls the Wispr Flow REST API (`POST https://platform-api.wisprflow.ai/api/v1/dash/api`).
   **The key never reaches the browser.** To enable it:
   ```bash
   cp .env.example .env     # then put your key in WISPR_API_KEY=
   npm run dev              # restart so the server reads .env
   ```
   Without a key the option is greyed out and the app keeps working on the browser engine.
   It sends domain words (Kolar, Chikkaballapur, mandi, quintal, tamatar…) as `dictionary_context` to improve recognition, and a language hint for Hindi / English (Kannada uses auto-detect).

2. **Wispr Flow app dictation.** Dictate with the Wispr Flow desktop or mobile app into the text box under the mic. With "auto-send" on, KisanSaathi answers a moment after dictation stops. Every input, whether browser voice, Wispr Flow API, Wispr Flow app, a typed line or a tapped button, goes through the same pipeline.

## How the conversation works

```
speech / text ──► parser (intent, crop, market, language) ──► dialog state machine ──► reply (voice + card)
```

- **Intents:** price · where to sell · leaf problem (tomato, with follow-up questions).
- **Confirm-by-voice:** before answering it reads back what it understood. It always does this when the speech engine's confidence is low or a market name was a near-miss (e.g. "colour" → Kolar). The farmer says yes / no (हाँ / नहीं / ಹೌದು / ಇಲ್ಲ). Can be switched off in Settings.
- **Where to sell:** compares 3 markets by *market price − rough transport cost* (₹1.5 per quintal per km, editable) and names the best.
- **Leaf problems:** asks spot colour and recent rain, then gives *likely* causes and a safe first step. It never states pesticide doses and always sends the farmer to the agriculture officer / KVK (Kisan Call Centre 1800 180 1551).

### Noise, accents, mixed languages

- Microphone is opened with echo cancellation, noise suppression and auto-gain (Wispr Flow engine path); a live level ring shows the farmer they are heard.
- Empty or unclear audio → "couldn't catch that, say it again". After two failures → plain-language help plus three large buttons (Price / Where to sell / Leaf problem).
- Parser handles Devanagari, Kannada script and romanised Hinglish/Kannada in one sentence, with spelling variants (tamatar / tomato / ಟೊಮೇಟೊ / टमाटर) and fuzzy matching for misheard place names.
- Reply language follows what the farmer actually spoke, per turn.
- Quick answer buttons on every question, for when speech fails entirely.

## What is real and what is mocked

| Part | Status |
|---|---|
| Voice in (browser speech, Wispr Flow API, Wispr Flow app) | Real |
| Intent parsing, confirm loop, ranking, replies in 3 languages | Real, rule-based, unit-tested |
| Mandi prices | **Sample data** in `src/lib/mandiData.js` (3 markets × 3 crops × 14 days). Every price card is badged "SAMPLE DATA" with its date. Swap in live data (e.g. Agmarknet on data.gov.in) by replacing that file. |
| Transport distances / cost | Rough estimates, editable |
| Leaf guidance | 3 small hand-written entries (early blight, late blight, yellowing) for tomato only. Not a diagnosis. |

## Known limits (honest list)

- **Browser speech needs Chrome/Edge and internet** (the browser sends audio to its own speech service). Kannada recognition and a Kannada *voice* depend on the device. If no Kannada/Hindi voice is installed, answers show as large text instead of being spoken wrongly.
- The browser engine listens in **one language per tap** (chosen by the language chip). The Wispr Flow API engine auto-detects for Kannada.
- The Wispr Flow API path was written against the public API docs and unit-tested only up to the network call; it was **not run against a live key** in this repo's CI. Try it once with your key before demoing.
- Prices are sample data. Not for real selling decisions.

## Project layout

```
src/lib/parser.js      understand an utterance (rules, fuzzy match, language detect)
src/lib/dialog.js      conversation state machine (pure, testable)
src/lib/mandi.js       price lookup, weekly trend, net-of-transport ranking
src/lib/responses.js   every reply in en / hi / kn
src/lib/speech.js      browser speech recognition + synthesis
src/lib/wispr.js       Wispr Flow client (recording, WAV encode, proxy call)
vite.config.js         dev/preview server incl. the /api/transcribe Wispr proxy
```

## Demo script (3 minutes)

1. 20 s: the problem (price from a middleman, no time to read forms).
2. Tap the mic, ask in Hinglish: "Mera tamatar Kolar mein kahan bechun?" → read-back → "haan" → spoken answer + ranking card.
3. Tap **Noisy: "Kolar" misheard** → it asks "is that right?" instead of guessing. Say "nahi" → it asks again.
4. Switch to Kannada, ask the price → Kannada answer.
5. Leaf problem → follow-up questions → cautious guidance + KVK number.
6. Show the Wispr Flow engine / dictation, then the impact line.
