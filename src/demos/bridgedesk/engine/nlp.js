/*
 * BridgeDesk NLP layer.
 *
 * Every step sits behind a small interface so a production deployment can swap the local,
 * deterministic implementation for a hosted model without touching routing or UI:
 *
 *   provider.normalize(text, lang)        -> { tokens, normalized }
 *   provider.train(intents)               -> stats
 *   provider.classify(tokens)             -> { ranked: [{intent, score}], coverage, unknownWords }
 *   provider.entities(text, context)      -> { amount?, recipient?, orderId? }
 *   provider.sentiment(text)              -> { score, reasons }
 *
 * The local provider: concept lexicon (maps words from several languages and transliterations
 * to one shared concept), TF-IDF over words + word pairs + character 3-grams. The score blends
 * cosine similarity to the closest approved example with similarity to the intent's centroid,
 * scaled down when many words are unknown.
 * Scores are MATCH SCORES, not probabilities. policy.js turns them into bands using thresholds
 * from Settings.
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});
  const { asciiDigits } = BD.util;

  /** Lower-case, unify digits, drop Latin accents, unify Arabic letter variants. Keeps Indic vowel signs. */
  function fold(text) {
    return asciiDigits(String(text || ''))
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .normalize('NFC')
      .replace(/[ً-ٰٟـ]/g, '') // Arabic diacritics and tatweel
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      // Zero-width joiners (common in Malayalam and Hindi typing) are dropped from what customers type,
      // so drop them from the training examples too, or "പാസ്‌വേഡ്" would not match its own example.
      .replace(/[\u200B-\u200D\uFEFF]/g, '');
  }

  function rawTokens(text) {
    return fold(text)
      .replace(/(\d)[,](\d{3})/g, '$1$2')
      .replace(/[^\p{L}\p{M}\p{N}⟦⟧\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  // Concept lexicon: every listed word (any language/script) becomes the concept on the left.
  const LEXICON = {
    send: 'send sent sending transfer transfers transferring remit remittance wire enviar envia envie mandar manda mande transferir transferencia ارسل ارسال تحويل حول حولي ابعث ayakkanam ayakanam ayakkanum ayakku ayakkan ayachu ayakkuka അയക്കണം അയക്കുക അയക്കാൻ അയച്ചു അയക്ക് भेजना भेजें भेजो भेज भेजने bhejna bhejo ट्रांसफर',
    money: 'money cash funds dinero plata فلوس مال المال نقود مبلغ paisa panam kaash പണം പൈസ കാശ് पैसे पैसा रकम',
    arrived: 'arrived arrive arrives received receive reached got credited llego llegado recibio recibido recibieron وصل وصلت استلم استلمت ethiyo ethi etthiyo kittiyo kitti kittiyilla ethiyilla എത്തിയോ എത്തി കിട്ടിയോ കിട്ടി കിട്ടിയില്ല എത്തിയില്ല पहुंचा पहुँचा मिला मिले',
    status: 'where status track tracking trace donde estado rastrear seguimiento اين وين حاله تتبع evide എവിടെ कहाँ कहां स्थिति',
    order: 'order orders package parcel purchase shipment pedido pedidos compra paquete طلب طلبي الطلب طرد شحنه ഓർഡർ ऑर्डर पार्सल',
    delivery: 'delivery deliver delivered shipping shipped entrega enviado envio llega توصيل شحن delivery ഡെലിവറി डिलीवरी',
    cancel: 'cancel cancellation cancelled canceled cancelar cancela cancelacion anular الغاء الغي الغاء الغيه radd റദ്ദാക്കണം റദ്ദാക്കുക रद्द कैंसल',
    refund: 'refund refunds reimburse return returns reembolso devolucion devolver reembolsar استرداد استرجاع ارجاع refund റീഫണ്ട് रिफंड वापसी',
    password: 'password passcode login log signin locked contrasena clave acceso iniciar sesion كلمه المرور مرور دخول الدخول حسابي പാസ്‌വേഡ് ലോഗിൻ पासवर्ड लॉगिन',
    forgot: 'forgot forget reset recover olvide olvidado restablecer recuperar نسيت استعاده marannu മറന്നു भूल भूला',
    hours: 'hours open opening close closing closed available horario horas abierto abren cierran ساعات مواعيد دوام مفتوح samayam eppol സമയം എപ്പോൾ समय खुला घंटे',
    fee: 'fee fees charge charges cost costs commission rate rates exchange comision tarifa tasa cambio cuesta cobran رسوم عموله سعر الصرف തുക ഫീസ് നിരക്ക് शुल्क फीस दर',
    howmuch: 'ethra etra cuanto cuantos كم എത്ര कितना कितने',
    card: 'card cards debit credit tarjeta بطاقه بطاقتي البطاقه കാർഡ് कार्ड',
    lost: 'lost lose stolen missing steal perdi perdida perdido robada robado robaron robo ضاعت فقدت سرقت مسروقه ضائعه kaanunnilla nashtappettu കാണുന്നില്ല നഷ്ടപ്പെട്ടു खो खोया खोई चोरी',
    fraud: 'fraud scam scammed hacked hack unauthorized unauthorised suspicious fraude estafa hackeada hackeado sospechoso احتيال نصب اختراق مشبوه thattippu തട്ടിപ്പ് धोखा धोखाधड़ी फ्रॉड',
    charged: 'charged deducted debited billed twice double duplicate cobraron cobro cobrado doble descontaron خصم مرتين مكرر kurachu കുറച്ചു कटा कटे दोबारा',
    wrong: 'wrong incorrect mistake error equivocado incorrecto خطا غلط thettu തെറ്റ് गलत',
    human: 'human person agent someone staff representative operator real humano persona agente alguien representante شخص موظف انسان وكيل aal aalodu ആളോട് മനുഷ്യൻ इंसान एजेंट व्यक्ति',
    talk: 'talk speak chat call hablar llamar hablen تحدث اتكلم كلم اكلم samsarikkanam സംസാരിക്കണം बात',
    update: 'update change edit actualizar cambiar تحديث تغيير غير maattanam മാറ്റണം बदलना बदलें अपडेट',
    contact: 'phone number email address mobile telefono correo direccion هاتف رقم ايميل بريد عنوان ഫോൺ നമ്പർ फोन नंबर ईमेल पता',
    not: 'not never didnt hasnt havent nunca لم لا ما مو illa ഇല്ല नहीं',
    family: 'mom mother mum mommy dad father brother sister wife husband son daughter family mama madre papa padre hermano hermana esposa esposo hijo hija امي ام ابي اخي اختي زوجتي زوجي amma umma achan chettan aniyan ammakku ummakku അമ്മ ഉമ്മ അച്ഛൻ माँ मां पापा भाई बहन पत्नी',
    hello: 'hi hello hey hola buenas buenos مرحبا السلام اهلا namaskaram നമസ്കാരം नमस्ते salaam',
    thanks: 'thanks thank thx gracias شكرا nanni നന്ദി धन्यवाद shukriya शुक्रिया',
  };

  const STOPWORDS = (
    'a an the to is are am was be been my i me im you your it this that of for and or in on at with please pls plz can could would will do does did have has ' +
    'el la los las de del que y en mi me un una por para lo es al se ' +
    'في من علي الي عن هل انا يا و ' +
    'ente njan enikku onnu aanu alle ano ' +
    'എന്റെ ഞാൻ എനിക്ക് ഒന്ന് ' +
    'मेरा मेरी मुझे है का की के को में से और क्या'
  ).split(/\s+/);

  const FRUSTRATION = (
    'useless worst angry frustrated fed waste cheat cheated nonsense ridiculous again still third 3rd terrible horrible nobody ' +
    'inutil peor enfadado harto otra vez tercera nadie horrible ' +
    'سيء زهقت غاضب تالت ثالث مره اخري ' +
    'kashtam mathi madutthu maduthu deshyam veendum കഷ്ടം മടുത്തു ദേഷ്യം വീണ്ടും ' +
    'बेकार गुस्सा फिर परेशान'
  ).split(/\s+/);

  // Very small English stemmer: enough to match "transfers" with "transfer".
  function stem(word) {
    if (!/^[a-z]+$/.test(word) || word.length <= 4) return word;
    if (word.endsWith('ing') && word.length > 6) return word.slice(0, -3);
    if (word.endsWith('ed') && word.length > 5) return word.slice(0, -2);
    if (word.endsWith('es') && word.length > 5) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
    return word;
  }

  const WEIGHTS = { word: 1, pair: 0.6, char: 0.22 };

  /**
   * options (all optional; used by the evaluation's ablation study):
   *   weights: { word, pair, char }  feature weights; 0 switches a feature family off
   *   lexicon: false                 skip the multilingual concept lexicon (raw stems only)
   *   coverage: false                do not scale scores down for unfamiliar words
   */
  function createLocalProvider(options) {
    const opts = options || {};
    const W = Object.assign({}, WEIGHTS, opts.weights);
    const canon = new Map();
    if (opts.lexicon !== false) for (const [concept, words] of Object.entries(LEXICON)) {
      for (const w of words.split(/\s+/)) if (w) canon.set(fold(w), concept);
    }
    const stop = new Set(STOPWORDS.map(fold));
    const frustration = new Set(FRUSTRATION.map(fold));

    let index = [];
    let centroids = new Map();
    let nb = null;
    // Scoring: 'nearest' (best single example), 'centroid' (intent average),
    // 'blend' (mean of the two; default) or 'nb' (multinomial Naive Bayes posterior; not on the same scale).
    const SCORING = opts.scoring || 'blend';
    let idf = new Map();
    let stats = { examples: 0, intents: 0, vocabulary: 0 };

    function normalize(text) {
      const tokens = [];
      for (const tok of rawTokens(text)) {
        if (/^⟦.*⟧$/.test(tok)) continue; // masked personal data never influences intent
        if (/^\d+(\.\d+)?k?$/.test(tok)) { tokens.push('num'); continue; }
        if (stop.has(tok)) continue;
        let c = canon.get(tok);
        if (!c) {
          const s = stem(tok);
          c = canon.get(s) || s;
        }
        if (!stop.has(c)) tokens.push(c);
      }
      return { tokens, normalized: tokens.join(' ') };
    }

    function features(tokens) {
      const f = new Map();
      const add = (k, w) => f.set(k, (f.get(k) || 0) + w);
      tokens.forEach((t, i) => {
        if (W.word) add('w:' + t, W.word);
        if (i > 0 && W.pair) add('p:' + tokens[i - 1] + '_' + t, W.pair);
        if (t !== 'num' && W.char) {
          const padded = '#' + t + '#';
          for (let j = 0; j + 3 <= padded.length; j++) add('c:' + padded.slice(j, j + 3), W.char);
        }
      });
      return f;
    }

    function vectorise(feat) {
      const v = new Map();
      let norm = 0;
      for (const [k, tf] of feat) {
        const w = tf * (idf.get(k) || 0);
        if (w > 0) { v.set(k, w); norm += w * w; }
      }
      norm = Math.sqrt(norm) || 1;
      for (const [k, w] of v) v.set(k, w / norm);
      return v;
    }

    function cosine(a, b) {
      let s = 0;
      const [small, big] = a.size < b.size ? [a, b] : [b, a];
      for (const [k, w] of small) { const o = big.get(k); if (o) s += w * o; }
      return s;
    }

    /** intents: [{ id, examples: { locale: [phrases] } }]. Only approved intents should be passed in. */
    /** offTopic: { locale: [phrases] } used as a "none of these" reference; never returned as an intent. */
    function train(intents, offTopic) {
      const docs = [];
      const OFF = '__off_topic';
      if (offTopic && opts.offTopic !== false) intents = intents.concat([{ id: OFF, examples: offTopic }]);
      for (const intent of intents) {
        for (const list of Object.values(intent.examples || {})) {
          for (const ex of list) docs.push({ intentId: intent.id, feat: features(normalize(ex).tokens) });
        }
      }
      const df = new Map();
      // Word weights come from real intents only, so the off-topic reference never changes ranking.
      const weighted = docs.filter((d) => d.intentId !== OFF);
      for (const d of weighted) for (const k of d.feat.keys()) df.set(k, (df.get(k) || 0) + 1);
      idf = new Map();
      const n = weighted.length;
      for (const [k, c] of df) idf.set(k, Math.log((n + 1) / (c + 1)) + 1);
      index = docs.map((d) => ({ intentId: d.intentId, vec: vectorise(d.feat) }));
      // Centroid per intent (mean of its normalised example vectors), and Naive Bayes counts.
      centroids = new Map();
      const byIntent = new Map();
      for (const d of index) { if (!byIntent.has(d.intentId)) byIntent.set(d.intentId, []); byIntent.get(d.intentId).push(d.vec); }
      for (const [id, vecs] of byIntent) {
        const c = new Map();
        for (const v of vecs) for (const [k, w] of v) c.set(k, (c.get(k) || 0) + w / vecs.length);
        let norm = 0;
        for (const w of c.values()) norm += w * w;
        norm = Math.sqrt(norm) || 1;
        for (const [k, w] of c) c.set(k, w / norm);
        centroids.set(id, c);
      }
      nb = { counts: new Map(), totals: new Map(), priors: new Map(), vocab: idf.size };
      for (const d of docs) {
        if (!nb.counts.has(d.intentId)) { nb.counts.set(d.intentId, new Map()); nb.totals.set(d.intentId, 0); nb.priors.set(d.intentId, 0); }
        const cm = nb.counts.get(d.intentId);
        for (const [k, tf] of d.feat) { cm.set(k, (cm.get(k) || 0) + tf); nb.totals.set(d.intentId, nb.totals.get(d.intentId) + tf); }
        nb.priors.set(d.intentId, nb.priors.get(d.intentId) + 1);
      }
      stats = { examples: docs.length, intents: intents.filter((i) => i.id !== OFF).length, vocabulary: idf.size, offTopic: intents.some((i) => i.id === OFF) };
      return stats;
    }

    function nbScores(feat) {
      const out = new Map();
      let mx = -Infinity;
      const n = [...nb.priors.values()].reduce((a, b) => a + b, 0);
      for (const [id, cm] of nb.counts) {
        let s = Math.log(nb.priors.get(id) / n);
        const tot = nb.totals.get(id) + 0.1 * (nb.vocab + 1);
        for (const [k, tf] of feat) if (idf.has(k)) s += tf * Math.log(((cm.get(k) || 0) + 0.1) / tot);
        out.set(id, s);
        if (s > mx) mx = s;
      }
      let z = 0;
      for (const [id, s] of out) { const e = Math.exp(s - mx); out.set(id, e); z += e; }
      for (const [id, e] of out) out.set(id, e / z);
      return out;
    }

    function classify(tokens) {
      const feat = features(tokens);
      const vec = vectorise(feat);
      let best = new Map();
      if (SCORING === 'nb') best = nbScores(feat);
      else {
        for (const doc of index) {
          const s = cosine(vec, doc.vec);
          const cur = best.get(doc.intentId);
          if (cur == null || s > cur) best.set(doc.intentId, s);
        }
        if (SCORING === 'centroid' || SCORING === 'blend') {
          for (const [id, c] of centroids) {
            const s = cosine(vec, c);
            best.set(id, SCORING === 'centroid' ? s : (best.get(id) + s) / 2);
          }
        }
      }
      // Coverage: share of the customer's words the model has seen. Unfamiliar questions are
      // scaled down instead of trusted ("Can I get a gold loan?" shares one word with training).
      const words = tokens.filter((t) => t !== 'num');
      const known = words.filter((t) => idf.has('w:' + t)).length;
      const coverage = words.length ? known / words.length : 0;
      const factor = opts.coverage === false ? 1 : 0.35 + 0.65 * coverage;
      const offRaw = best.get('__off_topic');
      best.delete('__off_topic');
      const ranked = [...best.entries()]
        .map(([intent, s]) => ({ intent, score: Math.round(s * factor * 1000) / 1000 }))
        .sort((a, b) => b.score - a.score);
      // Which of the customer's words the top intent actually knows (for the single-word-match guard in policy).
      const topC = ranked.length ? centroids.get(ranked[0].intent) : null;
      const matched = topC ? [...new Set(words.filter((t) => topC.has('w:' + t)))] : [];
      return {
        ranked,
        matched,
        offTopic: offRaw == null ? null : Math.round(offRaw * factor * 1000) / 1000,
        coverage: Math.round(coverage * 100) / 100,
        unknownWords: words.filter((t) => !idf.has('w:' + t)),
      };
    }

    function entities(text, context) {
      const ctx = context || {};
      const out = {};
      let t = asciiDigits(String(text || ''));

      const order = t.match(/\bSL[-\s]?(\d{5})\b/i);
      if (order) { out.orderId = 'SL-' + order[1]; t = t.replace(order[0], ' '); }

      const lower = fold(t).replace(/(\d),(\d{3})/g, '$1$2');
      const CUR = '(\\$|usd|dollars?|dolares?|dolar|دولار|डॉलर|€|eur|euros?|₹|inr|rupees?|rs\\.?|roopa|രൂപ|रुपये|£|gbp|pounds?|libras?|mxn|pesos?|aed|dirhams?|درهم|egp|جنيه)';
      const m = lower.match(new RegExp(CUR + '?\\s*(\\d+(?:\\.\\d+)?)(?!\\d|st\\b|nd\\b|rd\\b|th\\b|%)\\s*(k)?\\b\\s*' + CUR + '?', 'u'));
      if (m) {
        let value = parseFloat(m[2]);
        if (m[3]) value *= 1000;
        const word = m[1] || m[4] || '';
        const currency = currencyOf(word);
        if (value > 0) out.amount = { value, currency, text: m[0].trim() };
      }

      const toks = rawTokens(t);
      for (const c of ctx.contacts || []) {
        const aliases = c.aliases.map(fold);
        const hit = toks.find((tok) => aliases.some((a) => tok === a || (a.length >= 4 && tok.startsWith(a))));
        if (hit) { out.recipient = { id: c.id, text: hit }; break; }
      }
      return out;
    }

    function currencyOf(word) {
      if (!word) return null;
      if (/\$|usd|dolar|dollar|دولار|डॉलर/.test(word)) return 'USD';
      if (/€|eur/.test(word)) return 'EUR';
      if (/₹|inr|rupee|rs|roopa|രൂപ|रुपये/.test(word)) return 'INR';
      if (/£|gbp|pound|libra/.test(word)) return 'GBP';
      if (/mxn|peso/.test(word)) return 'MXN';
      if (/aed|dirham|درهم/.test(word)) return 'AED';
      if (/egp|جنيه/.test(word)) return 'EGP';
      return null;
    }

    function sentiment(text) {
      const toks = rawTokens(text);
      const hits = toks.filter((t) => frustration.has(t));
      let score = hits.length * 0.35;
      const reasons = hits.map((h) => '"' + h + '"');
      if ((String(text).match(/[!！]/g) || []).length >= 2) { score += 0.3; reasons.push('repeated "!"'); }
      const letters = String(text).replace(/[^A-Za-z]/g, '');
      if (letters.length >= 8 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.6) { score += 0.3; reasons.push('CAPITALS'); }
      score = Math.min(1, score);
      return { score: Math.round(score * 100) / 100, reasons };
    }

    return {
      id: 'local-tfidf',
      name: 'Local deterministic (runs in the browser)',
      limits: [
        'Matches wording against approved examples; it does not understand new topics.',
        'Scores are match scores, not calibrated probabilities.',
        'Spelling variants are handled by character 3-grams and a hand-made lexicon.',
      ],
      normalize, train, classify, entities, sentiment, scoring: SCORING,
      stats: () => stats,
    };
  }

  BD.nlp = { createLocalProvider, fold, rawTokens, LEXICON };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
