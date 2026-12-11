export const VOICE_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)', short: 'English' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)', short: 'Hindi' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)', short: 'Telugu' },
  { code: 'or-IN', label: 'ଓଡ଼ିଆ (Odia)', short: 'Odia' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)', short: 'Tamil' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)', short: 'Kannada' },
  { code: 'ml-IN', label: 'മലയാളം (Malayalam)', short: 'Malayalam' },
  { code: 'mr-IN', label: 'मराठी (Marathi)', short: 'Marathi' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)', short: 'Bengali' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)', short: 'Gujarati' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', short: 'Punjabi' },
  { code: 'as-IN', label: 'অসমীয়া (Assamese)', short: 'Assamese' },
  { code: 'ur-IN', label: 'اردو (Urdu)', short: 'Urdu' },
  { code: 'fr-FR', label: 'Français (French)', short: 'French' },
  { code: 'es-ES', label: 'Español (Spanish)', short: 'Spanish' },
];

function spaceTrainDigits(trainNumber) {
  return String(trainNumber || '').split('').join(' ');
}

export function buildTrainAnnouncement(train, langCode = 'en-IN') {
  if (!train) return '';
  const numSpoken = spaceTrainDigits(train.trainNumber);
  const name = train.trainName || '';
  const type = train.type || 'Express';
  const fromName = train.from?.name || train.from?.code || '';
  const toName = train.to?.name || train.to?.code || '';
  const dep = train.departureTime || '';
  const arr = train.arrivalTime || '';
  const dur = train.duration || '';

  switch (langCode) {
    case 'hi-IN':
      return `यात्रीगण कृपया ध्यान दें। ट्रेन संख्या ${numSpoken}, ${name}, प्रकार ${type}, ${fromName} से ${dep} बजे प्रस्थान करेगी और ${toName} पर ${arr} बजे पहुँचेगी। कुल यात्रा समय ${dur} है।`;
    case 'te-IN':
      return `ప్రయాణికులారా దయచేసి గమనించండి. రైలు నంబర్ ${numSpoken}, ${name}, ${type} రైలు, ${fromName} నుండి ${dep} గంటలకు బయలుదేరి ${toName} కు ${arr} గంటలకు చేరుకుంటుంది. ప్రయాణ సమయం ${dur}.`;
    case 'or-IN':
      return `ଯାତ୍ରୀମାନେ ଦୟାକରି ଧ୍ୟାନ ଦିଅନ୍ତୁ। ଟ୍ରେନ୍ ନମ୍ବର ${numSpoken}, ${name}, ${type} ଟ୍ରେନ୍, ${fromName} ରୁ ${dep} ସମୟରେ ଛାଡ଼ି ${toName} ରେ ${arr} ସମୟରେ ପହଞ୍ଚିବ। ମୋଟ ସମୟ ${dur}।`;
    case 'ta-IN':
      return `பயணிகள் கவனத்திற்கு. ரயில் எண் ${numSpoken}, ${name}, ${fromName} நிலையத்திலிருந்து ${dep} மணிக்குப் புறப்பட்டு ${toName} நிலையத்திற்கு ${arr} மணிக்குச் சென்றடையும். பயண நேரம் ${dur}.`;
    case 'kn-IN':
      return `ಪ್ರಯಾಣಿಕರೇ ದಯವಿಟ್ಟು ಗಮನಿಸಿ. ರೈಲು ಸಂಖ್ಯೆ ${numSpoken}, ${name}, ${fromName} ನಿಂದ ${dep} ಕ್ಕೆ ಹೊರಟು ${toName} ಗೆ ${arr} ಕ್ಕೆ ತಲುಪುತ್ತದೆ. ಪ್ರಯಾಣದ ಅವಧಿ ${dur}.`;
    case 'ml-IN':
      return `യാത്രക്കാരുടെ ശ്രദ്ധയ്ക്ക്. ട്രെയിൻ നമ്പർ ${numSpoken}, ${name}, ${fromName} സ്റ്റേഷനിൽ നിന്ന് ${dep} നു പുറപ്പെട്ട് ${toName} സ്റ്റേഷനിൽ ${arr} നു എത്തിച്ചേരും. യാത്രാ സമയം ${dur}.`;
    case 'mr-IN':
      return `प्रवाशांनी कृपया लक्ष द्यावे. गाडी क्रमांक ${numSpoken}, ${name}, ${fromName} येथून ${dep} वाजता सुटेल आणि ${toName} येथे ${arr} वाजता पोहोचेल. एकूण प्रवास वेळ ${dur}.`;
    case 'bn-IN':
      return `যাত্রীদের দৃষ্টি আকর্ষণ করছি। ট্রেন নম্বর ${numSpoken}, ${name}, ${fromName} থেকে ${dep} টায় ছেড়ে ${toName} স্টেশনে ${arr} টায় পৌঁছাবে। মোট সময় ${dur}।`;
    case 'gu-IN':
      return `મુસાફરોને વિનંતી છે કે ધ્યાન આપે. ટ્રેન નંબર ${numSpoken}, ${name}, ${fromName} થી ${dep} વાગ્યે ઉપડશે અને ${toName} ખાતે ${arr} વાગ્યે પહોંચશે. મુસાફરીનો સમય ${dur}.`;
    case 'pa-IN':
      return `ਯਾਤਰੀਆਂ ਨੂੰ ਬੇਨਤੀ ਹੈ ਕਿ ਧਿਆਨ ਦਿਓ। ਰੇਲਗੱਡੀ ਨੰਬਰ ${numSpoken}, ${name}, ${fromName} ਤੋਂ ${dep} ਵਜੇ ਰਵਾਨਾ ਹੋਵੇਗੀ ਅਤੇ ${toName} ਵਿਖੇ ${arr} ਵਜੇ ਪਹੁੰਚੇਗੀ।`;
    case 'as-IN':
      return `যাত্ৰীসকলে অনুগ্ৰহ কৰি মন দিয়ক। ৰে'ল নম্বৰ ${numSpoken}, ${name}, ${fromName} ৰ পৰা ${dep} বজাত এৰি ${toName} ত ${arr} বজাত উপস্থিত হ'ব।`;
    case 'ur-IN':
      return `مسافروں سے گزارش ہے کہ توجہ دیں۔ ٹرین نمبر ${numSpoken}، ${name}، ${fromName} سے ${dep} بجے روانہ ہو کر ${toName} پر ${arr} بجے پہنچے گی۔`;
    case 'fr-FR':
      return `Attention aux voyageurs. Le train numéro ${numSpoken}, ${name}, partira de ${fromName} à ${dep} et arrivera à ${toName} à ${arr}. Durée du trajet ${dur}.`;
    case 'es-ES':
      return `Atención pasajeros. El tren número ${numSpoken}, ${name}, saldrá de ${fromName} a las ${dep} y llegará a ${toName} a las ${arr}. Duración ${dur}.`;
    default:
      return `Attention passengers. Train ${numSpoken}, ${name}, ${type}, departs ${fromName} at ${dep} and arrives ${toName} at ${arr}. Total travel time ${dur}.`;
  }
}

export function buildSummaryAnnouncement(count, locationLabel, langCode = 'en-IN') {
  const place = locationLabel || 'your search';
  switch (langCode) {
    case 'hi-IN':
      return `${place} के लिए कुल ${count} ट्रेनें मिली हैं। प्रमुख ट्रेनों की जानकारी सुनें।`;
    case 'te-IN':
      return `${place} కోసం మొత్తం ${count} రైళ్లు కనుగొనబడ్డాయి. ముఖ్య రైళ్ల వివరాలు వినండి.`;
    case 'or-IN':
      return `${place} ପାଇଁ ମୋଟ ${count} ଟି ଟ୍ରେନ୍ ମିଳିଛି। ପ୍ରମୁଖ ଟ୍ରେନ୍ ସୂଚନା ଶୁଣନ୍ତୁ।`;
    case 'ta-IN':
      return `${place} தேடலுக்கு மொத்தம் ${count} ரயில்கள் கண்டறியப்பட்டுள்ளன.`;
    case 'kn-IN':
      return `${place} ಗಾಗಿ ಒಟ್ಟು ${count} ರೈಲುಗಳು ಲಭ್ಯವಿವೆ.`;
    case 'ml-IN':
      return `${place} എന്നതിനായി ആകെ ${count} ട്രെയിനുകൾ കണ്ടെത്തി.`;
    case 'mr-IN':
      return `${place} साठी एकूण ${count} गाड्या सापडल्या आहेत.`;
    case 'bn-IN':
      return `${place}-এর জন্য মোট ${count}টি ট্রেন পাওয়া গেছে।`;
    case 'gu-IN':
      return `${place} માટે કુલ ${count} ટ્રેનો મળી છે.`;
    case 'pa-IN':
      return `${place} ਲਈ ਕੁੱਲ ${count} ਰੇਲਗੱਡੀਆਂ ਮਿਲੀਆਂ ਹਨ।`;
    case 'as-IN':
      return `${place} ৰ বাবে মুঠ ${count} খন ৰে'ল পোৱা গৈছে।`;
    case 'ur-IN':
      return `${place} کے لیے کل ${count} ٹرینیں دستیاب ہیں۔`;
    case 'fr-FR':
      return `${count} trains trouvés pour ${place}. Voici les principaux départs.`;
    case 'es-ES':
      return `Se encontraron ${count} trenes para ${place}. Escuche los detalles principales.`;
    default:
      return `Found ${count} trains for ${place}. Announcing top matching trains.`;
  }
}

export function pickSpeechVoice(voices = [], langCode = 'en-IN') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const exact = voices.find((v) => v.lang?.toLowerCase() === langCode.toLowerCase());
  if (exact) return exact;

  const base = langCode.split('-')[0].toLowerCase();
  const baseMatch = voices.find((v) => v.lang?.toLowerCase().startsWith(base));
  if (baseMatch) return baseMatch;

  const indiaFallback = voices.find((v) => v.lang?.toLowerCase() === 'en-in');
  if (indiaFallback) return indiaFallback;

  const enFallback = voices.find((v) => v.lang?.toLowerCase().startsWith('en'));
  return enFallback || voices[0] || null;
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopVoiceOver() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakQueue(items, langCode, { rate = 1, onItemStart, onComplete, onFallbackInfo } = {}) {
  if (!isSpeechSupported() || !Array.isArray(items) || items.length === 0) {
    if (onComplete) onComplete();
    return () => {};
  }

  let cancelled = false;
  window.speechSynthesis.cancel();

  const voices = window.speechSynthesis.getVoices() || [];
  const chosenVoice = pickSpeechVoice(voices, langCode);
  const base = langCode.split('-')[0].toLowerCase();
  const hasNativeLangVoice = voices.some((v) =>
    v.lang?.toLowerCase().startsWith(base)
  );
  if (onFallbackInfo) {
    onFallbackInfo(!hasNativeLangVoice && voices.length > 0 ? chosenVoice?.lang || 'en' : '');
  }

  let index = 0;

  function speakNext() {
    if (cancelled || index >= items.length) {
      if (!cancelled && onComplete) onComplete();
      return;
    }

    const current = items[index];
    index += 1;
    if (onItemStart) onItemStart(current);

    const utterance = new SpeechSynthesisUtterance(current.text);
    utterance.lang = hasNativeLangVoice ? langCode : chosenVoice?.lang || langCode;
    if (chosenVoice) utterance.voice = chosenVoice;
    utterance.rate = rate;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (!cancelled) speakNext();
    };
    utterance.onerror = () => {
      if (!cancelled) speakNext();
    };

    window.speechSynthesis.speak(utterance);
  }

  speakNext();

  return () => {
    cancelled = true;
    window.speechSynthesis.cancel();
  };
}
