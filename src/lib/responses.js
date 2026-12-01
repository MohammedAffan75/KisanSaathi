// Everything KisanSaathi says back, in English, Hindi and Kannada.
// Spoken replies are kept short (about 20 seconds) and in simple sentences.
// Advice is deliberately cautious: "likely", no pesticide doses, always "confirm with KVK".

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  kn: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
}

export function fmtDate(lang, iso) {
  const [, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[lang][m - 1]}`
}

export function money(lang, n) {
  if (lang === 'en') return `₹${Number(n).toLocaleString('en-IN')}`
  if (lang === 'hi') return `${n} रुपये`
  return `${n} ರೂಪಾಯಿ`
}

function pctText(lang, pct) {
  const n = Math.round(Math.abs(pct))
  const up = pct > 0
  if (n < 1) {
    return { en: 'about the same as a week ago', hi: 'पिछले हफ्ते के लगभग बराबर', kn: 'ಕಳೆದ ವಾರದಷ್ಟೇ ಇದೆ' }[lang]
  }
  if (lang === 'en') return `${n} percent ${up ? 'higher' : 'lower'} than a week ago`
  if (lang === 'hi') return `पिछले हफ्ते से ${n} प्रतिशत ${up ? 'ज़्यादा' : 'कम'}`
  return `ಕಳೆದ ವಾರಕ್ಕಿಂತ ${n} ಶೇಕಡಾ ${up ? 'ಹೆಚ್ಚು' : 'ಕಡಿಮೆ'}`
}

function dataNote(lang, date, sample) {
  if (lang === 'en') return sample ? `This is sample data as of ${date}.` : `Data as of ${date}.`
  if (lang === 'hi') return sample ? `यह ${date} तक का नमूना डेटा है।` : `${date} तक का डेटा।`
  return sample ? `ಇದು ${date} ವರೆಗಿನ ಮಾದರಿ ಡೇಟಾ.` : `${date} ವರೆಗಿನ ಡೇಟಾ.`
}

const KVK = {
  en: 'Kisan Call Centre: 1800 180 1551.',
  hi: 'किसान कॉल सेंटर का नंबर 1800 180 1551 है।',
  kn: 'ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್ ಸಂಖ್ಯೆ 1800 180 1551.',
}

export const T = {
  en: {
    retryNoise: () => "Sorry, I couldn't catch that. It was a bit noisy. Please say it again.",
    help: () => 'Let me make it easier. Tap one of the buttons, or say: tomato price, where to sell tomatoes, or tell me about a leaf problem.',
    askCrop: () => 'Which crop? Tomato, onion or potato?',
    askIntent: (cn) => `Do you want today's price for ${cn}, or to know where to sell it?`,
    confirm: ({ intent, cn, mn }) =>
      intent === 'price'
        ? `You asked for the ${cn} price at ${mn} market. Is that right?`
        : `You want to know where to sell ${cn}, starting from ${mn}. Is that right?`,
    reconfirm: () => 'Please say yes or no.',
    afterNo: () => 'No problem. Please say it again.',
    price: ({ cn, mn, modal, min, max, pct, date, sample }) =>
      `At ${mn} market, ${cn} is ${money('en', modal)} per quintal, usually between ${money('en', min)} and ${money('en', max)}. That is ${pctText('en', pct)}. ${dataNote('en', date, sample)}`,
    sell: ({ cn, best, bestName, homeName, homeNet, date, sample }) =>
      (best.km === 0
        ? `For ${cn}, selling at ${bestName} market is best today: ${money('en', best.net)} per quintal with no transport. The other markets net less after transport.`
        : `For ${cn}, the best option today is ${bestName}. After about ${money('en', best.transport)} per quintal for transport, it nets ${money('en', best.net)}, against ${money('en', homeNet)} at ${homeName}.`) +
      ` ${dataNote('en', date, sample)} Transport is a rough estimate.`,
    askColor: () => 'Are the spots black or brown, or are the leaves turning yellow?',
    askRain: () => 'Has it rained, or been humid, in the last few days?',
    advice: (key) =>
      ({
        early_blight:
          'This is likely early blight, a fungal disease that starts on the lower leaves. As a first step, remove the affected lower leaves and take them out of the field, keep water off the leaves, and mulch under the plants. Please confirm any spray with your agriculture officer or KVK before buying anything.',
        late_blight: `After rain or humidity, spots like this can also be late blight, which spreads very fast. Remove affected leaves and plants right away, avoid working among wet plants, and contact your agriculture officer or KVK today. ${KVK.en}`,
        yellowing:
          'Yellow leaves can come from a nutrient problem, or from leaf curl virus spread by whiteflies. Check whether the leaves are curling or whiteflies are present. Remove badly affected plants, and confirm any spray or fertiliser with your agriculture officer or KVK first.',
      })[key],
    adviceUnknown: () => `I can't tell from this description. Please show the plant to your agriculture officer or KVK. ${KVK.en}`,
    diagnoseOnlyTomato: () => `In this prototype I only have leaf guidance for tomato. For other crops, please ask your agriculture officer or KVK. ${KVK.en}`,
    noData: () => "I don't have price data for that crop and market yet.",
  },

  hi: {
    retryNoise: () => 'माफ़ कीजिए, शोर की वजह से मैं सुन नहीं पाया। कृपया दोबारा बोलिए।',
    help: () => 'मैं आसान करता हूँ। किसी बटन को दबाइए, या बोलिए: टमाटर का भाव, कहाँ बेचूं, या पत्तों की बीमारी।',
    askCrop: () => 'कौन सी फ़सल? टमाटर, प्याज या आलू?',
    askIntent: (cn) => `आप ${cn} का आज का भाव जानना चाहते हैं, या कहाँ बेचना है यह?`,
    confirm: ({ intent, cn, mn }) =>
      intent === 'price'
        ? `आपने ${mn} मंडी में ${cn} का भाव पूछा। क्या यह सही है?`
        : `आप ${mn} से ${cn} कहाँ बेचें, यह जानना चाहते हैं। क्या यह सही है?`,
    reconfirm: () => 'कृपया हाँ या नहीं बोलिए।',
    afterNo: () => 'कोई बात नहीं। कृपया फिर से बोलिए।',
    price: ({ cn, mn, modal, min, max, pct, date, sample }) =>
      `${mn} मंडी में ${cn} का भाव ${modal} रुपये प्रति क्विंटल है, आमतौर पर ${min} से ${max} रुपये के बीच। यह ${pctText('hi', pct)}। ${dataNote('hi', date, sample)}`,
    sell: ({ cn, best, bestName, homeName, homeNet, date, sample }) =>
      (best.km === 0
        ? `${cn} के लिए आज ${bestName} मंडी में बेचना सबसे अच्छा है: ${best.net} रुपये प्रति क्विंटल, ढुलाई के बिना। दूसरी मंडियों में ढुलाई के बाद कम बचता है।`
        : `${cn} के लिए आज सबसे अच्छा विकल्प ${bestName} है। लगभग ${best.transport} रुपये प्रति क्विंटल ढुलाई के बाद ${best.net} रुपये बचते हैं, जबकि ${homeName} में ${homeNet} रुपये।`) +
      ` ${dataNote('hi', date, sample)} ढुलाई का खर्च मोटा अंदाज़ा है।`,
    askColor: () => 'धब्बे काले या भूरे हैं, या पत्ते पीले हो रहे हैं?',
    askRain: () => 'क्या पिछले कुछ दिनों में बारिश हुई है या नमी रही है?',
    advice: (key) =>
      ({
        early_blight:
          'यह शायद अर्ली ब्लाइट है, यानी फफूंद की बीमारी, जो निचले पत्तों से शुरू होती है। पहले कदम के तौर पर संक्रमित निचले पत्ते तोड़कर खेत से बाहर डालिए, पत्तों पर पानी न पड़ने दीजिए और पौधों के नीचे मल्चिंग कीजिए। कोई भी दवा लेने से पहले अपने कृषि अधिकारी या केवीके से पक्का कर लीजिए।',
        late_blight: `बारिश और नमी के बाद ऐसे धब्बे लेट ब्लाइट भी हो सकते हैं, जो बहुत तेज़ी से फैलता है। संक्रमित पत्ते और पौधे तुरंत हटाइए, गीले पौधों के बीच काम मत कीजिए, और आज ही अपने कृषि अधिकारी या केवीके से संपर्क कीजिए। ${KVK.hi}`,
        yellowing:
          'पत्ते पीले होने के पीछे पोषक तत्वों की कमी या वायरस वाला पत्ता-मरोड़ रोग हो सकता है, जो सफेद मक्खी से फैलता है। देखिए कि पत्ते मुड़ रहे हैं या सफेद मक्खी दिख रही है। ज़्यादा बीमार पौधे हटाइए, और दवा या खाद से पहले अपने कृषि अधिकारी या केवीके से पक्का कर लीजिए।',
      })[key],
    adviceUnknown: () => `इस विवरण से मैं पक्का नहीं बता सकता। कृपया पौधा अपने कृषि अधिकारी या केवीके को दिखाइए। ${KVK.hi}`,
    diagnoseOnlyTomato: () => `इस प्रोटोटाइप में मेरे पास सिर्फ़ टमाटर के पत्तों की जानकारी है। दूसरी फ़सलों के लिए कृपया अपने कृषि अधिकारी या केवीके से पूछिए। ${KVK.hi}`,
    noData: () => 'इस फ़सल और मंडी का भाव मेरे पास अभी नहीं है।',
  },

  kn: {
    retryNoise: () => 'ಕ್ಷಮಿಸಿ, ಗದ್ದಲದಿಂದ ನನಗೆ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.',
    help: () => 'ನಾನು ಸುಲಭ ಮಾಡುತ್ತೇನೆ. ಒಂದು ಬಟನ್ ಒತ್ತಿ, ಅಥವಾ ಹೇಳಿ: ಟೊಮೇಟೊ ಬೆಲೆ, ಎಲ್ಲಿ ಮಾರಲಿ, ಅಥವಾ ಎಲೆ ರೋಗ.',
    askCrop: () => 'ಯಾವ ಬೆಳೆ? ಟೊಮೇಟೊ, ಈರುಳ್ಳಿ ಅಥವಾ ಆಲೂಗಡ್ಡೆ?',
    askIntent: (cn) => `${cn} ಇವತ್ತಿನ ಬೆಲೆ ಬೇಕೇ, ಅಥವಾ ಎಲ್ಲಿ ಮಾರಬೇಕು ಎಂದು ತಿಳಿಯಬೇಕೇ?`,
    confirm: ({ intent, cn, mn }) =>
      intent === 'price'
        ? `ನೀವು ${mn} ಮಂಡಿಯಲ್ಲಿ ${cn} ಬೆಲೆ ಕೇಳಿದ್ದೀರಿ. ಸರಿಯೇ?`
        : `ನೀವು ${mn} ಇಂದ ${cn} ಎಲ್ಲಿ ಮಾರಬೇಕು ಎಂದು ಕೇಳಿದ್ದೀರಿ. ಸರಿಯೇ?`,
    reconfirm: () => 'ದಯವಿಟ್ಟು ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.',
    afterNo: () => 'ಪರವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.',
    price: ({ cn, mn, modal, min, max, pct, date, sample }) =>
      `${mn} ಮಂಡಿಯಲ್ಲಿ ${cn} ಬೆಲೆ ಕ್ವಿಂಟಲ್‌ಗೆ ${modal} ರೂಪಾಯಿ, ಸಾಮಾನ್ಯವಾಗಿ ${min} ರಿಂದ ${max} ರೂಪಾಯಿ. ಇದು ${pctText('kn', pct)}. ${dataNote('kn', date, sample)}`,
    sell: ({ cn, best, bestName, homeName, homeNet, date, sample }) =>
      (best.km === 0
        ? `${cn} ಗೆ ಇವತ್ತು ${bestName} ಮಂಡಿಯಲ್ಲಿ ಮಾರುವುದು ಉತ್ತಮ: ಸಾಗಣೆ ಇಲ್ಲದೆ ಕ್ವಿಂಟಲ್‌ಗೆ ${best.net} ರೂಪಾಯಿ. ಬೇರೆ ಮಂಡಿಗಳಲ್ಲಿ ಸಾಗಣೆ ನಂತರ ಕಡಿಮೆ ಉಳಿಯುತ್ತದೆ.`
        : `${cn} ಗೆ ಇವತ್ತಿನ ಉತ್ತಮ ಆಯ್ಕೆ ${bestName}. ಕ್ವಿಂಟಲ್‌ಗೆ ಸುಮಾರು ${best.transport} ರೂಪಾಯಿ ಸಾಗಣೆ ವೆಚ್ಚದ ನಂತರ ${best.net} ರೂಪಾಯಿ ಉಳಿಯುತ್ತದೆ, ${homeName} ನಲ್ಲಿ ${homeNet} ರೂಪಾಯಿ.`) +
      ` ${dataNote('kn', date, sample)} ಸಾಗಣೆ ವೆಚ್ಚ ಸ್ಥೂಲ ಅಂದಾಜು.`,
    askColor: () => 'ಕಲೆಗಳು ಕಪ್ಪು ಅಥವಾ ಕಂದು ಬಣ್ಣದ್ದೇ, ಅಥವಾ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತಿವೆಯೇ?',
    askRain: () => 'ಕಳೆದ ಕೆಲವು ದಿನಗಳಲ್ಲಿ ಮಳೆ ಬಂದಿದೆಯೇ ಅಥವಾ ತೇವ ಇತ್ತೇ?',
    advice: (key) =>
      ({
        early_blight:
          'ಇದು ಬಹುಶಃ ಅರ್ಲಿ ಬ್ಲೈಟ್, ಅಂದರೆ ಶಿಲೀಂಧ್ರ ರೋಗ; ಇದು ಕೆಳಗಿನ ಎಲೆಗಳಿಂದ ಶುರುವಾಗುತ್ತದೆ. ಮೊದಲ ಹೆಜ್ಜೆಯಾಗಿ ರೋಗ ಬಂದ ಕೆಳಗಿನ ಎಲೆಗಳನ್ನು ತೆಗೆದು ಹೊಲದಿಂದ ಹೊರಗೆ ಹಾಕಿ, ಎಲೆಗಳ ಮೇಲೆ ನೀರು ಬೀಳದಂತೆ ನೋಡಿಕೊಳ್ಳಿ. ಯಾವುದೇ ಔಷಧಿ ತರುವ ಮೊದಲು ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕೆವಿಕೆಯನ್ನು ಕೇಳಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
        late_blight: `ಮಳೆ ಮತ್ತು ತೇವದ ನಂತರ ಇಂತಹ ಕಲೆಗಳು ಲೇಟ್ ಬ್ಲೈಟ್ ಕೂಡ ಆಗಿರಬಹುದು; ಇದು ತುಂಬಾ ವೇಗವಾಗಿ ಹರಡುತ್ತದೆ. ರೋಗ ಬಂದ ಎಲೆ ಮತ್ತು ಗಿಡಗಳನ್ನು ಈಗಲೇ ತೆಗೆಯಿರಿ, ಒದ್ದೆ ಗಿಡಗಳ ನಡುವೆ ಕೆಲಸ ಮಾಡಬೇಡಿ, ಇಂದೇ ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕೆವಿಕೆಯನ್ನು ಸಂಪರ್ಕಿಸಿ. ${KVK.kn}`,
        yellowing:
          'ಎಲೆ ಹಳದಿಯಾಗಲು ಪೋಷಕಾಂಶ ಕೊರತೆ ಅಥವಾ ಬಿಳಿ ನೊಣದಿಂದ ಹರಡುವ ವೈರಸ್ ಎಲೆ ಸುರುಳಿ ರೋಗ ಕಾರಣವಾಗಿರಬಹುದು. ಎಲೆಗಳು ಸುರುಳಿಯಾಗುತ್ತಿವೆಯೇ, ಬಿಳಿ ನೊಣ ಕಾಣುತ್ತಿದೆಯೇ ಎಂದು ನೋಡಿ. ತುಂಬಾ ಬಾಧಿತ ಗಿಡಗಳನ್ನು ತೆಗೆಯಿರಿ, ಔಷಧಿ ಅಥವಾ ಗೊಬ್ಬರಕ್ಕೆ ಮೊದಲು ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕೆವಿಕೆಯನ್ನು ಕೇಳಿ.',
      })[key],
    adviceUnknown: () => `ಈ ವಿವರಣೆಯಿಂದ ನನಗೆ ಖಚಿತವಾಗಿ ಹೇಳಲು ಆಗುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಗಿಡವನ್ನು ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕೆವಿಕೆಗೆ ತೋರಿಸಿ. ${KVK.kn}`,
    diagnoseOnlyTomato: () => `ಈ ಮಾದರಿಯಲ್ಲಿ ನನ್ನ ಬಳಿ ಟೊಮೇಟೊ ಎಲೆಗಳ ಮಾಹಿತಿ ಮಾತ್ರ ಇದೆ. ಬೇರೆ ಬೆಳೆಗಳಿಗೆ ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕೆವಿಕೆಯನ್ನು ಕೇಳಿ. ${KVK.kn}`,
    noData: () => 'ಈ ಬೆಳೆ ಮತ್ತು ಮಂಡಿಯ ಬೆಲೆ ನನ್ನ ಬಳಿ ಇನ್ನೂ ಇಲ್ಲ.',
  },
}

// Short button labels / texts. The text is what gets "said" when a button is tapped,
// so it goes through exactly the same parser as real speech.
export const LABELS = {
  yes: { en: 'Yes', hi: 'हाँ', kn: 'ಹೌದು' },
  no: { en: 'No', hi: 'नहीं', kn: 'ಇಲ್ಲ' },
  price: { label: { en: 'Price', hi: 'भाव', kn: 'ಬೆಲೆ' }, text: { en: 'Price', hi: 'भाव', kn: 'ಬೆಲೆ' } },
  sell: {
    label: { en: 'Where to sell', hi: 'कहाँ बेचूं', kn: 'ಎಲ್ಲಿ ಮಾರಲಿ' },
    text: { en: 'Where to sell', hi: 'कहाँ बेचूं', kn: 'ಎಲ್ಲಿ ಮಾರಲಿ' },
  },
  leaf: {
    label: { en: 'Leaf problem', hi: 'पत्तों की बीमारी', kn: 'ಎಲೆ ರೋಗ' },
    text: { en: 'Leaf problem', hi: 'पत्तों की बीमारी', kn: 'ಎಲೆ ರೋಗ' },
  },
  black: {
    label: { en: 'Black / brown spots', hi: 'काले / भूरे धब्बे', kn: 'ಕಪ್ಪು / ಕಂದು ಕಲೆ' },
    text: { en: 'black spots', hi: 'काले धब्बे', kn: 'ಕಪ್ಪು ಕಲೆ' },
  },
  yellow: {
    label: { en: 'Yellow leaves', hi: 'पीले पत्ते', kn: 'ಹಳದಿ ಎಲೆ' },
    text: { en: 'yellow leaves', hi: 'पीले पत्ते', kn: 'ಹಳದಿ ಎಲೆ' },
  },
}
