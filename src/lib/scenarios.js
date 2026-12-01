// One-tap demo utterances. They are fed through the SAME pipeline as real speech
// (parser -> dialog -> reply), so they show the real behaviour, including the
// confirm-by-voice step that catches a noisy or misheard phrase.
//
// `confidence` simulates the speech engine's confidence score.

export const SCENARIOS = [
  { id: 'hinglish-sell', label: 'Hinglish: where to sell', text: 'Mera tamatar Kolar mein kahan bechun?' },
  { id: 'kannada-price', label: 'Kannada: price', text: 'ಕೋಲಾರ ಮಂಡಿಯಲ್ಲಿ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು' },
  { id: 'noisy-misheard', label: 'Noisy: "Kolar" misheard', text: 'tomato price in colour', confidence: 0.42 },
  { id: 'leaf', label: 'Leaf problem', text: 'Mere tamatar ke patton pe daag aa rahe hain' },
]
