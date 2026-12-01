// Words the rule-based parser understands. Everything here is matched after the
// text is lower-cased and Unicode-normalised, so Hindi (Devanagari), Kannada
// script, romanised Hinglish and English can all be mixed in one sentence.
//
// Latin terms match at the START of a word (so "sell" also matches "selling").
// Devanagari/Kannada terms match as substrings (so stems cover inflections).

export const LANGS = ['en', 'hi', 'kn']

export const CROPS = {
  tomato: {
    name: { en: 'tomato', hi: 'टमाटर', kn: 'ಟೊಮೇಟೊ' },
    terms: [
      'tomato', 'tamatar', 'tamaatar', 'tamato', 'tometo', 'tamate',
      'टमाटर', 'ಟೊಮೇಟೊ', 'ಟೊಮೆಟೊ', 'ಟೊಮ್ಯಾಟೊ', 'ಟೊಮ್ಯಾಟೋ', 'ಟೊಮೇಟೋ', 'ಟೊಮೆಟೋ',
    ],
  },
  onion: {
    name: { en: 'onion', hi: 'प्याज', kn: 'ಈರುಳ್ಳಿ' },
    terms: ['onion', 'pyaz', 'pyaaz', 'piyaz', 'eerulli', 'erulli', 'प्याज', 'ಈರುಳ್ಳಿ'],
  },
  potato: {
    name: { en: 'potato', hi: 'आलू', kn: 'ಆಲೂಗಡ್ಡೆ' },
    terms: ['potato', 'aloo', 'alu ', 'aalu', 'alugadde', 'आलू', 'ಆಲೂಗಡ್ಡೆ', 'ಆಲೂಗೆಡ್ಡೆ'],
  },
}

export const MANDIS = {
  kolar: {
    name: { en: 'Kolar', hi: 'कोलार', kn: 'ಕೋಲಾರ' },
    terms: ['kolar', 'kolaar', 'colar', 'kollar', 'colour', 'kolara', 'कोलार', 'ಕೋಲಾರ'],
  },
  chikkaballapur: {
    name: { en: 'Chikkaballapur', hi: 'चिक्कबल्लापुर', kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ' },
    terms: [
      'chikkaballapur', 'chikballapur', 'chikkaballapura', 'chikkaballapuram', 'chickballapur',
      'चिक्कबल्लापुर', 'चिकबल्लापुर', 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ',
    ],
  },
  bengaluru: {
    name: { en: 'Bengaluru Yeshwanthpur', hi: 'बेंगलुरु यशवंतपुर', kn: 'ಬೆಂಗಳೂರು ಯಶವಂತಪುರ' },
    terms: [
      'bengaluru', 'bangalore', 'bengalore', 'bengaluru', 'yeshwanthpur', 'yeshwantpur', 'yeshvantpur',
      'बेंगलुरु', 'बेंगलूर', 'बैंगलोर', 'बंगलौर', 'यशवंतपुर', 'ಬೆಂಗಳೂರು', 'ಯಶವಂತಪುರ',
    ],
  },
}

// "Where should I sell": strong phrases, unambiguous.
export const WHERE_STRONG = [
  'kahan bech', 'kahaan bech', 'kaha bech', 'kidhar bech', 'kahan becha',
  'where to sell', 'where should i sell', 'where can i sell', 'where do i sell',
  'which mandi', 'best mandi', 'kis mandi', 'kaun si mandi', 'konsi mandi', 'kaunsi mandi',
  'कहां बेच', 'कहाँ बेच', 'किस मंडी', 'कौन सी मंडी', 'कौनसी मंडी',
  'ಎಲ್ಲಿ ಮಾರ', 'ಯಾವ ಮಂಡಿ', 'elli maar', 'yava mandi', 'yaava mandi',
]

// "Sell" words that on their own lean toward where-to-sell, but lose to a price word.
export const WHERE_WEAK = [
  'bechun', 'bechu', 'bechna', 'becha', 'bechne', 'bech', 'sell', 'selling',
  'बेचूं', 'बेचूँ', 'बेचना', 'बेचने', 'बेच', 'ಮಾರಬೇಕು', 'ಮಾರಲಿ', 'ಮಾರಾಟ', 'maraata', 'marali',
]

export const PRICE_TERMS = [
  'price', 'rate', 'bhaav', 'bhav', 'bhaw', 'bhao', 'bhaao', 'daam', 'kimat', 'keemat',
  'kitne ka', 'kitna', 'how much',
  'भाव', 'दाम', 'रेट', 'कीमत', 'कितना', 'कितने',
  'ಬೆಲೆ', 'ದರ', 'ಭಾವ', 'ಎಷ್ಟು', 'bele', 'beley', 'dhara', 'eshtu', 'estu',
]

// Leaf / crop-health problem words (diagnose intent).
export const SYMPTOM_TERMS = {
  spots: ['spot', 'daag', 'dag ', 'dhabb', 'दाग', 'धब्ब', 'ಕಲೆ', 'ಚುಕ್ಕೆ'],
  yellowing: ['yellow', 'peele', 'peela', 'peeli', 'pila', 'पीले', 'पीला', 'पीली', 'ಹಳದಿ'],
  curling: ['curl', 'murd', 'सिकुड', 'मरोड़', 'ಸುರುಳಿ', 'ಮುದುಡ'],
  wilting: ['wilt', 'murjha', 'मुरझा', 'सूख', 'ಒಣಗ', 'ಬಾಡ'],
  pests: ['pest', 'insect', 'keet', 'kide', 'kida', 'कीड़', 'कीट', 'ಹುಳ', 'ಕೀಟ'],
  rot: ['rot ', 'rotting', 'sada', 'sadne', 'सड़', 'ಕೊಳೆ'],
}

export const DIAGNOSE_GENERIC = [
  'leaf', 'leaves', 'patte', 'patta', 'patton', 'bimari', 'bimaari', 'disease', 'rog',
  'पत्त', 'बीमारी', 'रोग', 'ಎಲೆ', 'ರೋಗ', 'ಕಾಯಿಲೆ',
]

export const BLACK_TERMS = [
  'black', 'kaale', 'kala', 'kaali', 'brown', 'bhoore', 'bhura', 'dark',
  'काले', 'काला', 'काली', 'भूरे', 'भूरा', 'ಕಪ್ಪು', 'ಕಂದು',
]
export const YELLOW_TERMS = [
  'yellow', 'peele', 'peela', 'peeli', 'pila', 'pili', 'पीले', 'पीला', 'पीली', 'ಹಳದಿ',
]

// Whole-word markers used to guess the language of romanised text.
export const HI_LATIN = [
  'mera', 'mere', 'meri', 'ka', 'ki', 'ke', 'kya', 'hai', 'hain', 'aaj', 'abhi', 'bhaav', 'bhav',
  'bhao', 'kahan', 'kahaan', 'bechun', 'bechna', 'tamatar', 'pyaz', 'aloo', 'mein', 'pe', 'se', 'ko',
  'kitna', 'kitne', 'nahi', 'nahin', 'haan', 'han', 'ji', 'sahi', 'theek', 'thik', 'galat', 'daag',
  'patte', 'patton', 'bimari', 'baarish', 'barish', 'bataiye', 'batao', 'bolo', 'boliye', 'phir',
  'dobara', 'fasal', 'kal', 'daam', 'kimat', 'kaale', 'peele', 'mandi',
]
export const KN_LATIN = [
  'bele', 'beley', 'eshtu', 'estu', 'elli', 'illi', 'maaru', 'maarali', 'marali', 'yaava', 'yava',
  'howdu', 'houdu', 'sari', 'illa', 'beda', 'tappu', 'eerulli', 'alugadde', 'ide', 'idhe', 'aagide',
  'agide', 'mele', 'kolara', 'tomato bele',
]
export const EN_WORDS = [
  'what', 'is', 'the', 'in', 'at', 'of', 'today', 'where', 'should', 'i', 'my', 'to', 'sell', 'price',
  'how', 'much', 'which', 'best', 'are', 'can', 'you', 'tell', 'me', 'please', 'for', 'market', 'spots',
  'leaves', 'rain', 'have', 'on', 'do', 'it', 'a', 'and',
]

export const YES_TOKENS = [
  'yes', 'yeah', 'yep', 'correct', 'right', 'ok', 'okay', 'haan', 'han', 'haa', 'ha', 'ji', 'jee',
  'sahi', 'theek', 'thik', 'bilkul', 'हाँ', 'हां', 'जी', 'सही', 'ठीक', 'बिलकुल',
  'ಹೌದು', 'ಸರಿ', 'howdu', 'houdu', 'sari',
]
export const NO_TOKENS = [
  'no', 'nope', 'wrong', 'galat', 'nahi', 'nahin', 'na', 'nai', 'नहीं', 'ना', 'गलत',
  'ಇಲ್ಲ', 'ಬೇಡ', 'ತಪ್ಪು', 'illa', 'beda', 'tappu',
]

export const cropName = (id, lang) => CROPS[id]?.name[lang] ?? id
export const mandiName = (id, lang) => MANDIS[id]?.name[lang] ?? id
