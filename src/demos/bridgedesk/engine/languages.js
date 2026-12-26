/*
 * Language registry and language/script detection.
 *
 * Capabilities are explicit so routing can check them instead of assuming:
 *   detect       we can recognise the language
 *   textInput    customers can type it and the classifier understands it
 *   response     approved answers can be stored and sent in it
 *   voiceInput   browser speech recognition is offered for it (needs a supporting browser)
 *   chatUI       customer chat buttons and system messages are localised
 *   agentUI      the agent workspace is localised
 *   rtl          right-to-left layout
 *   transliteration  typed in another script (e.g. Malayalam in Latin letters)
 * `quality` is honest: 'reviewed' (fluent-reviewed), 'draft' (written, not yet fluent-reviewed),
 * 'detect-only' (we can only recognise it and must offer a fallback or a person).
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  const ALL_CAPS = ['detect', 'textInput', 'response', 'voiceInput', 'chatUI', 'agentUI', 'rtl', 'transliteration'];

  function caps(list) {
    const out = {};
    for (const c of ALL_CAPS) out[c] = list.includes(c);
    return out;
  }

  const REGISTRY = [
    { code: 'en', name: 'English', native: 'English', script: 'Latn', dir: 'ltr', locale: 'en-US', speech: 'en-US', quality: 'reviewed',
      caps: caps(['detect', 'textInput', 'response', 'voiceInput', 'chatUI', 'agentUI']) },
    { code: 'es', name: 'Spanish', native: 'Español', script: 'Latn', dir: 'ltr', locale: 'es-ES', speech: 'es-ES', quality: 'draft',
      caps: caps(['detect', 'textInput', 'response', 'voiceInput', 'chatUI', 'agentUI']) },
    { code: 'ar', name: 'Arabic', native: 'العربية', script: 'Arab', dir: 'rtl', locale: 'ar', speech: 'ar-SA', quality: 'draft',
      caps: caps(['detect', 'textInput', 'response', 'voiceInput', 'chatUI', 'agentUI', 'rtl']) },
    { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Mlym', dir: 'ltr', locale: 'ml-IN', speech: 'ml-IN', quality: 'draft',
      caps: caps(['detect', 'textInput', 'response', 'voiceInput', 'chatUI']) },
    { code: 'ml-Latn', name: 'Malayalam (Latin letters)', native: 'Manglish', script: 'Latn', dir: 'ltr', locale: 'en-IN', speech: null, quality: 'draft',
      replyLocale: 'en', replyOptions: ['en', 'ml'],
      caps: caps(['detect', 'textInput', 'transliteration']) },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Deva', dir: 'ltr', locale: 'hi-IN', speech: 'hi-IN', quality: 'draft',
      caps: caps(['detect', 'textInput', 'response', 'voiceInput', 'chatUI']) },
    { code: 'fr', name: 'French', native: 'Français', script: 'Latn', dir: 'ltr', locale: 'fr-FR', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'de', name: 'German', native: 'Deutsch', script: 'Latn', dir: 'ltr', locale: 'de-DE', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'pt', name: 'Portuguese', native: 'Português', script: 'Latn', dir: 'ltr', locale: 'pt-PT', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'it', name: 'Italian', native: 'Italiano', script: 'Latn', dir: 'ltr', locale: 'it-IT', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Taml', dir: 'ltr', locale: 'ta-IN', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Arab', dir: 'rtl', locale: 'ur', speech: null, quality: 'detect-only', caps: caps(['detect', 'rtl']) },
    { code: 'fa', name: 'Persian', native: 'فارسی', script: 'Arab', dir: 'rtl', locale: 'fa', speech: null, quality: 'detect-only', caps: caps(['detect', 'rtl']) },
    { code: 'he', name: 'Hebrew', native: 'עברית', script: 'Hebr', dir: 'rtl', locale: 'he', speech: null, quality: 'detect-only', caps: caps(['detect', 'rtl']) },
    { code: 'ru', name: 'Russian', native: 'Русский', script: 'Cyrl', dir: 'ltr', locale: 'ru', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'zh', name: 'Chinese', native: '中文', script: 'Hani', dir: 'ltr', locale: 'zh', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'ja', name: 'Japanese', native: '日本語', script: 'Jpan', dir: 'ltr', locale: 'ja', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'ko', name: 'Korean', native: '한국어', script: 'Hang', dir: 'ltr', locale: 'ko', speech: null, quality: 'detect-only', caps: caps(['detect']) },
    { code: 'th', name: 'Thai', native: 'ไทย', script: 'Thai', dir: 'ltr', locale: 'th', speech: null, quality: 'detect-only', caps: caps(['detect']) },
  ];

  const SCRIPTS = [
    { script: 'Arab', re: /[؀-ۿݐ-ݿ]/ },
    { script: 'Deva', re: /[ऀ-ॿ]/ },
    { script: 'Mlym', re: /[ഀ-ൿ]/ },
    { script: 'Taml', re: /[஀-௿]/ },
    { script: 'Hebr', re: /[֐-׿]/ },
    { script: 'Cyrl', re: /[Ѐ-ӿ]/ },
    { script: 'Thai', re: /[฀-๿]/ },
    { script: 'Hang', re: /[가-힯ᄀ-ᇿ]/ },
    { script: 'Jpan', re: /[぀-ヿ]/ },
    { script: 'Hani', re: /[一-鿿]/ },
    { script: 'Latn', re: /[a-zA-ZÀ-ɏ]/ },
  ];

  const SCRIPT_DEFAULT = { Arab: 'ar', Deva: 'hi', Mlym: 'ml', Taml: 'ta', Hebr: 'he', Cyrl: 'ru', Thai: 'th', Hang: 'ko', Jpan: 'ja', Hani: 'zh' };

  // Latin-script marker words. Words shared by languages ("no", "a") are left out on purpose.
  const MARKERS = {
    en: 'the is are my i me you your how what where when why which who send sent money order orders cancel help please want need would could should can not card password account refund track tracking transfer delivery delivered business hours open close talk human agent person someone hi hello thanks thank yes stolen lost fraud scam charged twice wrong did does do have has it was this that today still again reset login code fee rate cost much many arrived arrive received package hey there good morning evening thanks thx hiya any hidden charges fees new address for deliveries hello hi'.split(' '),
    es: 'el la los las del que y en mi mis por para quiero necesito enviar envío envio dinero pedido pedidos cancelar tarjeta ayuda cómo como dónde donde cuándo cuando hola gracias contraseña cuenta sí una está es son tengo hacer quién persona hablar con mamá mama robada perdida fraude cobro doble reembolso horario cuánto cuanto llegó llego recibió recibio sigue otra vez puedo cobraron estafaron veces dos tarjeta'.split(' '),
    de: 'ich ist mein meine wo wie was nicht bitte danke bestellung geld karte konto hallo können kann möchte warum noch'.split(' '),
    pt: 'quero meu minha não você obrigado obrigada pedido dinheiro cartão onde está conta senha olá enviar cancelar'.split(' '),
    it: 'voglio mio mia dove è grazie ordine soldi carta conto ciao inviare annullare perché ancora'.split(' '),
    fr: 'le les des je mon ma mes est et pour avec bonjour merci commande carte argent envoyer où ça votre vous suis pas une aide compte mot passe rembourser annuler'.split(' '),
    'ml-Latn': 'ente njan enikku aanu alle illa venam venum ayakkanam ayakanam ayakku ayachu paisa panam ethiyo ethi kittiyo kitti kittiyilla varunnilla vannilla pattunnilla pattilla cheyyan cheyyanam evide eppol ethra etra nanni sheri sari namaskaram ammakku ummakku amma umma achan chettan aniyan engane enthu entha onnu kaanunnilla kodukkanam thirichu poyi samsarikkanam aalodu madutthu maduthu kashtam veendum'.split(' '),
  };
  const ACCENT = { es: /[ñáéíóú¿¡]/i, fr: /[àâçèêëîïôûùœ]/i, de: /[äöüß]/i, pt: /[ãõç]/i };
  // Manglish word endings (verb and case suffixes) that English and Spanish words rarely have.
  const ML_SUFFIX = /^[a-z]{2,}(?:anam|aanam|unnu|unnilla|illa|ille|aano|aanu|aamo|amo|umo|enthaa|kku|yyu|yyamo|ttu|chu|cha|ittu|eedu|aakki|aakkamo|varum|thurakkum)$/;
  const ML_WORDS = new Set('chetta chettan chechi enthokke enthaanu entha enthe aano und venda maattanam eppo nale ee thettaya randu pravashyam vechu pattichu sheriyalla kitiyo ayacha'.split(' '));

  // Character n-gram language model (Naive Bayes over 1–4-grams inside word boundaries), trained
  // from the approved example phrasings of Latin-script languages plus the marker words above.
  // Markers decide when they are clear; the n-gram model breaks ties and handles unseen words.
  const NB = { model: null };
  function grams(text) {
    const out = [];
    for (const w of text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}']+/u)) {
      if (!w) continue;
      const p = '<' + w + '>';
      for (let n = 1; n <= 4; n++) for (let i = 0; i + n <= p.length; i++) out.push(p.slice(i, i + n));
    }
    return out;
  }
  function trainProfiles(intents) {
    const docs = {};
    const push = (l, txt) => { (docs[l] = docs[l] || []).push(txt); };
    for (const it of intents || []) for (const [l, list] of Object.entries(it.examples || {})) if (['en', 'es', 'ml-Latn'].includes(l)) list.forEach((x) => push(l, x));
    for (const [l, list] of Object.entries(MARKERS)) push(l, list.join(' '));
    push('ml-Latn', [...ML_WORDS].join(' '));
    const model = { langs: {}, vocab: new Set() };
    for (const [l, list] of Object.entries(docs)) {
      const counts = new Map();
      let total = 0;
      for (const d of list) for (const g of grams(d)) { counts.set(g, (counts.get(g) || 0) + 1); total++; model.vocab.add(g); }
      model.langs[l] = { counts, total };
    }
    NB.model = model;
    return { languages: Object.keys(model.langs).length, grams: model.vocab.size };
  }
  /** Per-language probabilities from the n-gram model, or null when untrained / too little text. */
  function ngramProbs(text) {
    const m = NB.model;
    if (!m) return null;
    const gs = grams(text);
    if (gs.length < 12) return null;
    const V = m.vocab.size + 1;
    const ll = {};
    for (const [l, p] of Object.entries(m.langs)) {
      let s = 0;
      for (const g of gs) s += Math.log(((p.counts.get(g) || 0) + 0.5) / (p.total + 0.5 * V));
      ll[l] = s / gs.length;
    }
    // Sharpen per-gram averages back to message scale, then normalise.
    const k = Math.min(gs.length, 40);
    const mx = Math.max(...Object.values(ll));
    let z = 0;
    const pr = {};
    for (const [l, v] of Object.entries(ll)) { pr[l] = Math.exp((v - mx) * k); z += pr[l]; }
    for (const l of Object.keys(pr)) pr[l] /= z;
    return pr;
  }

  function registryWith(settings) {
    const overrides = (settings && settings.languages) || {};
    return REGISTRY.map((l) => {
      const o = overrides[l.code] || {};
      // A draft language becomes 'reviewed' only when a fluent reviewer's check has been recorded
      // (engine.recordLanguageReview). Built-in quality is never upgraded silently.
      const rv = ((settings && settings.languageReviews) || {})[l.code] || null;
      const quality = l.quality === 'draft' && rv && rv.status === 'reviewed' ? 'reviewed' : l.quality;
      return Object.assign({}, l, { enabled: o.enabled !== false, replyLocale: o.replyLocale || l.replyLocale || null, quality, review: rv });
    });
  }

  function get(code, settings) {
    return registryWith(settings).find((l) => l.code === code) || null;
  }

  function scriptCounts(text) {
    const counts = {};
    for (const ch of text) {
      for (const s of SCRIPTS) {
        if (s.re.test(ch)) { counts[s.script] = (counts[s.script] || 0) + 1; break; }
      }
    }
    return counts;
  }

  /**
   * Detect language and script.
   * Returns { lang, script, confidence: 'high'|'medium'|'low', mixed: [codes], reason }.
   * lang is 'und' when there is not enough signal (e.g. "1000" or "ok"); callers then keep the
   * conversation's remembered language.
   */
  function detect(rawText) {
    const text = String(rawText || '');
    const counts = scriptCounts(text);
    const scripts = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    if (!scripts.length) return { lang: 'und', script: null, confidence: 'low', mixed: [], reason: 'No letters to analyse' };

    const main = scripts[0];
    const mixed = [];
    if (main !== 'Latn') {
      let lang = SCRIPT_DEFAULT[main] || 'und';
      if (main === 'Arab') {
        if (/[ٹڈڑںےھ]/.test(text)) lang = 'ur';
        else if (/[پچژگک]/.test(text) && !/[ةى]/.test(text)) lang = 'fa';
      }
      if (main === 'Hani' && counts.Jpan) lang = 'ja';
      if (counts.Latn) {
        const latin = latinScores(text);
        const second = bestLatin(latin);
        if (second) mixed.push(second);
      }
      const confidence = counts[main] >= 3 ? 'high' : 'medium';
      return { lang, script: main, confidence, mixed: mixed.length ? [lang].concat(mixed) : [], reason: main + ' script' };
    }

    const scores = latinScores(text);
    const probs = ngramProbs(text);
    const nbBest = probs ? Object.entries(probs).sort((a, b) => b[1] - a[1])[0] : null;
    const ranked = Object.entries(scores).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (!ranked.length) {
      if (nbBest && nbBest[1] >= 0.8) return { lang: nbBest[0], script: 'Latn', confidence: 'medium', mixed: [], reason: 'Character n-gram model' };
      return { lang: 'und', script: 'Latn', confidence: 'low', mixed: [], reason: 'Latin letters, no known words' };
    }

    let [lang, top] = ranked[0];
    // A tie between marker lists is broken by the n-gram model.
    if (ranked[1] && ranked[1][1] === top && nbBest && ranked.some(([l, v]) => l === nbBest[0] && v === top)) lang = nbBest[0];
    // Manglish is usually mixed with English words; any Manglish marker makes it Manglish.
    if (scores['ml-Latn'] > 0 && lang === 'en') lang = 'ml-Latn';
    const others = ranked.filter(([l]) => l !== lang).map(([l]) => l);
    const lead = top - (ranked[1] ? ranked[1][1] : 0);
    const confidence = top >= 2 && lead >= 1 ? 'high' : top >= 1 ? 'medium' : 'low';
    return {
      lang,
      script: 'Latn',
      confidence,
      mixed: others.length ? [lang].concat(others) : [],
      reason: others.length ? 'Code-switched Latin text' : 'Latin-script word markers',
    };
  }

  function latinScores(text) {
    const words = text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}']+/u).filter(Boolean);
    const scores = {};
    for (const [lang, list] of Object.entries(MARKERS)) {
      const set = (MARKER_SETS[lang] = MARKER_SETS[lang] || new Set(list));
      scores[lang] = words.filter((w) => set.has(w)).length;
      if (ACCENT[lang] && ACCENT[lang].test(text)) scores[lang] += 1;
    }
    scores['ml-Latn'] += words.filter((w) => !MARKER_SETS['ml-Latn'].has(w) && (ML_WORDS.has(w) || ML_SUFFIX.test(w))).length;
    return scores;
  }
  const MARKER_SETS = {};

  function bestLatin(scores) {
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : null;
  }

  /** The locale an answer should be written in for a conversation language. */
  function replyLocaleFor(code, settings) {
    const l = get(code, settings);
    if (!l) return null;
    if (l.caps.response) return l.code;
    if (l.replyLocale) return l.replyLocale;
    return null;
  }

  BD.languages = { REGISTRY, ALL_CAPS, registryWith, get, detect, replyLocaleFor, MARKERS, trainProfiles, ngramProbs };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
