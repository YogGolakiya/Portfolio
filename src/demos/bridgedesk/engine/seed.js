/*
 * Demo workspace. EVERYTHING here is fictional: the company "Lumora", its customers, contacts,
 * orders, transfers, rates and fees. No real organisation is represented.
 *
 * Translations other than English are drafts that have not been checked by fluent reviewers;
 * the language registry marks them as 'draft' and the UI says so.
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  const SCHEMA_VERSION = 1;
  const DAY = 86400000;
  const HOUR = 3600000;
  const MIN = 60000;

  function defaultSettings() {
    return {
      workspaceName: 'Lumora Support',
      uiLocale: 'en',
      fallbackLocale: 'en',
      unsupportedBehavior: 'offer', // 'offer' = fallback language or person; 'agent' = straight to a person
      languages: {},                // per-language overrides: { code: { enabled, replyLocale } }
      languageReviews: {},          // fluent reviews recorded per draft language (engine.recordLanguageReview)
      policyVersion: 2,             // 2 = thresholds tuned for the blend scorer (see store.load migration)
      businessHours: { timezone: 'UTC', days: [1, 2, 3, 4, 5], open: '08:00', close: '20:00' },
      simulateHours: 'live',        // demo control: 'live' | 'open' | 'closed'
      policy: Object.assign({}, BD.policy.DEFAULT_POLICY),
      riskIntents: { fraud: 'urgent', lost_card: 'urgent', dispute: 'high', human: 'normal' },
      privacy: {
        patterns: { password: true, cvv: true, otp: true, card: true, govId: true, iban: true, email: true, phone: true, account: true },
        retentionDays: 30,
        revealRoles: ['supervisor', 'admin'],
      },
      integrations: { payments: 'mock', orders: 'mock', cardControls: 'mock', speech: 'browser', translation: 'none', nlp: 'local' },
      pricing: { walletCurrency: 'USD', fee: 2.99, maxPerTransfer: 2500, rates: { GBP: 0.79, MXN: 17.2, EGP: 48.5, INR: 83.4 }, etaMinutes: 2 },
    };
  }

  const USERS = [
    { id: 'u-maya', name: 'Jarvis', role: 'agent', roleLabel: 'Agent' },
    { id: 'u-omar', name: 'Ultron', role: 'supervisor', roleLabel: 'Supervisor · knowledge reviewer' },
    { id: 'u-ines', name: 'Friday', role: 'admin', roleLabel: 'Workspace admin' },
  ];

  function customers(now) {
    return [
      {
        id: 'cu-sam', name: 'Sam Carter', short: 'Sam', prefLang: 'en', wallet: { balance: 1840.5, currency: 'USD' }, cardLast4: '4821', cardFrozen: false,
        contacts: [{ id: 'jo', name: 'Jo Carter', relation: { en: 'sister', es: 'hermana', ar: 'أخت', ml: 'സഹോദരി', hi: 'बहन' }, country: 'United Kingdom', currency: 'GBP', aliases: ['sister', 'sis', 'jo', 'carter'] }],
        orders: [
          { id: 'SL-48213', item: 'Ceramic pour-over kettle', total: 64, status: 'processing', placedAt: now - 1 * DAY },
          { id: 'SL-47702', item: 'Wool travel blanket', total: 89, status: 'shipped', placedAt: now - 5 * DAY, eta: now + 2 * DAY },
        ],
        transfers: [{ id: 'TX-30981', contactId: 'jo', amount: 150, fee: 2.99, rate: 0.79, payout: 118.5, currency: 'GBP', at: now - 2 * DAY, status: 'credited' }],
      },
      {
        id: 'cu-lucia', name: 'Lucía Romero', short: 'Lucía', prefLang: 'es', wallet: { balance: 920, currency: 'USD' }, cardLast4: '1177', cardFrozen: false,
        contacts: [{ id: 'carmen', name: 'Carmen Romero', relation: { en: 'mother', es: 'mamá', ar: 'أم', ml: 'അമ്മ', hi: 'माँ' }, country: 'Mexico', currency: 'MXN', aliases: ['mama', 'mamá', 'madre', 'mamita', 'carmen', 'mom', 'mother'] }],
        orders: [
          { id: 'SL-48310', item: 'Linen bedding set', total: 120, status: 'processing', placedAt: now - 6 * HOUR },
          { id: 'SL-48001', item: 'Desk lamp', total: 45, status: 'delivered', placedAt: now - 9 * DAY },
        ],
        transfers: [{ id: 'TX-30722', contactId: 'carmen', amount: 200, fee: 2.99, rate: 17.2, payout: 3440, currency: 'MXN', at: now - 6 * DAY, status: 'credited' }],
      },
      {
        id: 'cu-layla', name: 'Layla Haddad', short: 'Layla', prefLang: 'ar', wallet: { balance: 2310, currency: 'USD' }, cardLast4: '6630', cardFrozen: false,
        contacts: [{ id: 'karim', name: 'Karim Haddad', relation: { en: 'brother', es: 'hermano', ar: 'أخ', ml: 'സഹോദരൻ', hi: 'भाई' }, country: 'Egypt', currency: 'EGP', aliases: ['brother', 'karim', 'أخي', 'اخي', 'أخويا', 'اخويا', 'كريم'] }],
        orders: [
          { id: 'SL-48122', item: 'Cast-iron pan', total: 58, status: 'processing', placedAt: now - 20 * HOUR },
          { id: 'SL-47950', item: 'Reading chair cushion', total: 36, status: 'shipped', placedAt: now - 4 * DAY, eta: now + 1 * DAY },
        ],
        transfers: [],
      },
      {
        id: 'cu-arjun', name: 'Arjun Nair', short: 'Arjun', prefLang: 'en', wallet: { balance: 1205, currency: 'USD' }, cardLast4: '9045', cardFrozen: false,
        contacts: [{ id: 'amma', name: 'Amma (Lakshmi Nair)', relation: { en: 'mother', es: 'madre', ar: 'أم', ml: 'അമ്മ', hi: 'माँ' }, country: 'India', currency: 'INR', aliases: ['amma', 'ammakku', 'ammaykku', 'mother', 'mom', 'lakshmi', 'അമ്മ', 'അമ്മയ്ക്ക്', 'അമ്മക്ക്'] }],
        orders: [{ id: 'SL-48277', item: 'Steel lunch box', total: 22, status: 'processing', placedAt: now - 3 * HOUR }],
        transfers: [{ id: 'TX-30850', contactId: 'amma', amount: 300, fee: 2.99, rate: 83.4, payout: 25020, currency: 'INR', at: now - 3 * DAY, status: 'credited' }],
      },
    ];
  }

  const L = (en, es, ar, ml, hi) => ({ en, es, ar, ml, hi });

  /** kind: smalltalk | answer | task | lookup | handoff. Only approved examples are trained on. */
  const INTENTS = [
    { id: 'greeting', kind: 'smalltalk', articleId: 'KB-001', label: L('Greeting', 'Saludo', 'تحية', 'അഭിവാദ്യം', 'अभिवादन'),
      examples: { en: ['hi', 'hello', 'hey there', 'good morning', 'hello is anyone there'], es: ['hola', 'buenas tardes', 'buenos días'], ar: ['مرحبا', 'السلام عليكم', 'أهلا'], ml: ['നമസ്കാരം'], 'ml-Latn': ['namaskaram'], hi: ['नमस्ते'] } },
    { id: 'thanks', kind: 'smalltalk', articleId: 'KB-002', label: L('Thanks', 'Agradecimiento', 'شكر', 'നന്ദി', 'धन्यवाद'),
      examples: { en: ['thanks', 'thank you so much', 'great thanks'], es: ['gracias', 'muchas gracias'], ar: ['شكرا', 'شكرا جزيلا'], ml: ['നന്ദി'], 'ml-Latn': ['nanni'], hi: ['धन्यवाद', 'शुक्रिया'] } },
    { id: 'send_money', kind: 'task', task: 'send_money', label: L('Send money', 'Enviar dinero', 'إرسال أموال', 'പണം അയയ്ക്കുക', 'पैसे भेजें'),
      examples: {
        en: ['send money', 'i want to send money to my mom', 'transfer 200 dollars to my sister', 'send 100 usd', 'wire money to my family', 'i need to send cash home', 'send 50 to jo'],
        es: ['quiero enviar dinero', 'enviar 100 dólares a mi mamá', 'mandar dinero a mi madre', 'transferir dinero a mi familia'],
        ar: ['أريد إرسال أموال', 'ارسل 100 دولار لأخي', 'تحويل فلوس لأخي', 'ابعث فلوس'],
        ml: ['പണം അയക്കണം', 'അമ്മയ്ക്ക് പണം അയക്കണം'],
        'ml-Latn': ['ammakku 500 ayakkanam', 'paisa ayakkanam', 'ammakku paisa ayakku', 'panam ayakkanam'],
        hi: ['पैसे भेजना है', 'माँ को पैसे भेजें', 'भाई को 100 डॉलर भेजो'],
      } },
    { id: 'track_transfer', kind: 'lookup', lookup: 'transfer', label: L('Track a transfer', 'Seguir una transferencia', 'تتبع تحويل', 'പണം എത്തിയോ എന്ന് നോക്കുക', 'ट्रांसफर की स्थिति'),
      examples: {
        en: ['did my money arrive', 'has my sister received the money', 'where is my transfer', 'transfer status', 'money not received yet', 'track my transfer'],
        es: ['llegó el dinero', 'mi mamá recibió el dinero', 'dónde está mi transferencia', 'estado de mi envío de dinero'],
        ar: ['هل وصلت الفلوس', 'أين التحويل', 'حالة التحويل', 'أخي استلم الفلوس'],
        ml: ['പണം എത്തിയോ', 'അമ്മയ്ക്ക് പണം കിട്ടിയോ'],
        'ml-Latn': ['paisa ethiyo', 'ammakku paisa kittiyo', 'panam ethiyilla'],
        hi: ['पैसे पहुंचे क्या', 'ट्रांसफर की स्थिति', 'माँ को पैसे मिले'],
      } },
    { id: 'transfer_fees', kind: 'answer', articleId: 'KB-101', label: L('Transfer fees and rates', 'Comisiones y tipo de cambio', 'رسوم التحويل وسعر الصرف', 'ഫീസും നിരക്കും', 'शुल्क और दर'),
      examples: {
        en: ['how much does it cost to send money', 'what is the fee', 'exchange rate today', 'transfer charges', 'what rate do you give'],
        es: ['cuánto cuesta enviar dinero', 'cuál es la comisión', 'tipo de cambio de hoy'],
        ar: ['كم رسوم التحويل', 'سعر الصرف اليوم', 'ما هي العمولة'],
        ml: ['ഫീസ് എത്ര', 'ഇന്നത്തെ നിരക്ക്'],
        'ml-Latn': ['fee ethra', 'rate ethra'],
        hi: ['शुल्क कितना है', 'आज की दर'],
      } },
    { id: 'cancel_order', kind: 'task', task: 'cancel_order', label: L('Cancel an order', 'Cancelar un pedido', 'إلغاء طلب', 'ഓർഡർ റദ്ദാക്കുക', 'ऑर्डर रद्द करें'),
      examples: {
        en: ['cancel my order', 'i want to cancel order SL-48213', 'please cancel the kettle order', 'stop my order', 'cancel purchase'],
        es: ['cancelar mi pedido', 'quiero cancelar el pedido', 'anular mi compra'],
        ar: ['إلغاء طلبي', 'أريد إلغاء الطلب', 'الغي الطلب'],
        ml: ['ഓർഡർ റദ്ദാക്കണം'],
        'ml-Latn': ['order cancel cheyyanam'],
        hi: ['ऑर्डर रद्द करना है', 'मेरा ऑर्डर कैंसल करो'],
      } },
    { id: 'track_order', kind: 'lookup', lookup: 'order', label: L('Track an order', 'Seguir un pedido', 'تتبع طلب', 'ഓർഡർ എവിടെ', 'ऑर्डर ट्रैक करें'),
      examples: {
        en: ['where is my order', 'track my package', 'when will my order arrive', 'order status', 'has my parcel shipped'],
        es: ['dónde está mi pedido', 'cuándo llega mi paquete', 'estado de mi pedido'],
        ar: ['أين طلبي', 'متى يصل الطلب', 'حالة الطلب', 'تتبع الشحنة'],
        ml: ['ഓർഡർ എവിടെ'],
        'ml-Latn': ['order evide', 'order eppol varum'],
        hi: ['मेरा ऑर्डर कहाँ है', 'पार्सल कब आएगा'],
      } },
    { id: 'refund_policy', kind: 'answer', articleId: 'KB-102', label: L('Refunds and returns', 'Reembolsos y devoluciones', 'الاسترداد والإرجاع', 'റീഫണ്ട്', 'रिफंड और वापसी'),
      examples: {
        en: ['how do refunds work', 'when will i get my refund', 'can i return an item', 'refund policy', 'how long does a refund take'],
        es: ['cómo funcionan los reembolsos', 'cuándo recibo mi reembolso', 'puedo devolver un producto'],
        ar: ['سياسة الاسترداد', 'متى أسترد فلوسي', 'هل يمكن إرجاع المنتج'],
        'ml-Latn': ['refund eppol kittum'],
        hi: ['रिफंड कब मिलेगा', 'वापसी की नीति'],
      } },
    { id: 'reset_password', kind: 'answer', articleId: 'KB-103', label: L('Sign-in and password', 'Inicio de sesión y contraseña', 'تسجيل الدخول وكلمة المرور', 'ലോഗിൻ, പാസ്‌വേഡ്', 'लॉगिन और पासवर्ड'),
      examples: {
        en: ['i forgot my password', 'reset password', 'cannot log in', 'my account is locked', 'how do i sign in'],
        es: ['olvidé mi contraseña', 'no puedo iniciar sesión', 'restablecer contraseña'],
        ar: ['نسيت كلمة المرور', 'لا أستطيع تسجيل الدخول', 'حسابي مقفل'],
        ml: ['പാസ്‌വേഡ് മറന്നു'],
        'ml-Latn': ['password marannu', 'login cheyyan pattunnilla'],
        hi: ['पासवर्ड भूल गया', 'लॉगिन नहीं हो रहा'],
      } },
    { id: 'update_contact', kind: 'answer', articleId: 'KB-104', label: L('Update contact details', 'Actualizar datos de contacto', 'تحديث بيانات الاتصال', 'ഫോൺ നമ്പർ മാറ്റുക', 'संपर्क विवरण बदलें'),
      examples: {
        en: ['change my phone number', 'update my email address', 'new mobile number', 'edit my address'],
        es: ['cambiar mi número de teléfono', 'actualizar mi correo'],
        ar: ['تغيير رقم الهاتف', 'تحديث البريد الإلكتروني'],
        'ml-Latn': ['phone number maattanam'],
        hi: ['फोन नंबर बदलना है'],
      } },
    { id: 'business_hours', kind: 'answer', articleId: 'KB-105', label: L('Support hours', 'Horario de atención', 'ساعات الدعم', 'സഹായ സമയം', 'सहायता का समय'),
      examples: {
        en: ['what are your hours', 'when are agents available', 'are you open on sunday', 'opening hours', 'what time do you close'],
        es: ['cuál es el horario', 'a qué hora abren', 'horario de atención'],
        ar: ['ما هي ساعات العمل', 'متى تفتحون', 'مواعيد الدوام'],
        ml: ['എപ്പോൾ തുറക്കും', 'സമയം എത്ര'],
        'ml-Latn': ['eppol open aakum'],
        hi: ['आप कब खुले हैं', 'समय क्या है'],
      } },
    { id: 'lost_card', kind: 'handoff', label: L('Lost or stolen card', 'Tarjeta perdida o robada', 'بطاقة مفقودة أو مسروقة', 'കാർഡ് നഷ്ടപ്പെട്ടു', 'कार्ड खो गया या चोरी'),
      examples: {
        en: ['i lost my card', 'my card was stolen', 'block my card', 'freeze my card', 'card missing'],
        es: ['perdí mi tarjeta', 'me robaron la tarjeta', 'bloquear mi tarjeta'],
        ar: ['فقدت بطاقتي', 'سرقت بطاقتي', 'أوقف البطاقة'],
        ml: ['കാർഡ് നഷ്ടപ്പെട്ടു'],
        'ml-Latn': ['card kaanunnilla'],
        hi: ['मेरा कार्ड खो गया', 'कार्ड चोरी हो गया'],
      } },
    { id: 'fraud', kind: 'handoff', label: L('Fraud or unauthorised activity', 'Fraude o actividad no autorizada', 'احتيال أو نشاط غير مصرح به', 'തട്ടിപ്പ്', 'धोखाधड़ी'),
      examples: {
        en: ['someone used my account without permission', 'fraud on my account', 'i think i was scammed', 'unauthorized payment', 'my account was hacked'],
        es: ['fraude en mi cuenta', 'me estafaron', 'pago no autorizado', 'hackearon mi cuenta'],
        ar: ['احتيال في حسابي', 'تم اختراق حسابي', 'دفع غير مصرح'],
        ml: ['തട്ടിപ്പ് നടന്നു'],
        'ml-Latn': ['thattippu nadannu'],
        hi: ['मेरे साथ धोखा हुआ', 'खाते में धोखाधड़ी'],
      } },
    { id: 'dispute', kind: 'handoff', label: L('Dispute a charge', 'Reclamar un cargo', 'الاعتراض على مبلغ', 'തെറ്റായ ചാർജ്', 'गलत शुल्क की शिकायत'),
      examples: {
        en: ['i was charged twice', 'wrong amount charged', 'money deducted but not received', 'duplicate charge on my order', 'refund not received after cancellation'],
        es: ['me cobraron dos veces', 'cobro duplicado', 'me descontaron dinero y no llegó'],
        ar: ['تم خصم المبلغ مرتين', 'خصم خطأ', 'خصم الفلوس وما وصلت'],
        ml: ['പണം കുറച്ചു പക്ഷേ എത്തിയില്ല'],
        'ml-Latn': ['paisa poyi pakshe ethiyilla', 'randu pravashyam kurachu'],
        hi: ['दो बार पैसे कटे', 'गलत शुल्क लगा'],
      } },
    { id: 'human', kind: 'handoff', label: L('Talk to a person', 'Hablar con una persona', 'التحدث مع موظف', 'ഒരാളോട് സംസാരിക്കണം', 'किसी व्यक्ति से बात'),
      examples: {
        en: ['talk to a human', 'i want to speak to an agent', 'real person please', 'connect me to someone', 'customer service representative'],
        es: ['hablar con una persona', 'quiero un agente', 'hablar con un humano'],
        ar: ['أريد التحدث مع موظف', 'كلمني شخص', 'موظف خدمة العملاء'],
        ml: ['ആളോട് സംസാരിക്കണം'],
        'ml-Latn': ['aalodu samsarikkanam'],
        hi: ['किसी इंसान से बात करनी है', 'एजेंट से बात'],
      } },
  ];

  const seedMeta = (at) => ({ status: 'approved', updatedAt: at, approvedBy: 'Content team (demo)' });
  const DRAFT = (at) => ({ status: 'draft', updatedAt: at, approvedBy: null });

  function articles(now) {
    const t = now - 20 * DAY;
    const v = (body, meta) => Object.assign({ body }, meta || seedMeta(t));
    return [
      { id: 'KB-001', intentId: 'greeting', title: 'Welcome message', tags: ['small talk'],
        variants: {
          en: v('Hi, I’m the Lumora assistant. I can send money from your Lumora Wallet, track transfers and orders, cancel an order, and answer questions about fees, refunds and signing in. You can ask for a person at any time.'),
          es: v('Hola, soy el asistente de Lumora. Puedo enviar dinero desde tu Lumora Wallet, seguir transferencias y pedidos, cancelar un pedido y responder dudas sobre comisiones, reembolsos e inicio de sesión. Puedes pedir hablar con una persona en cualquier momento.'),
          ar: v('مرحبًا، أنا مساعد Lumora. أستطيع إرسال الأموال من محفظة Lumora، وتتبع التحويلات والطلبات، وإلغاء طلب، والإجابة عن الرسوم والاسترداد وتسجيل الدخول. يمكنك طلب التحدث مع موظف في أي وقت.'),
          ml: v('നമസ്കാരം, ഞാൻ Lumora സഹായി. Lumora Wallet-ൽ നിന്ന് പണം അയയ്ക്കാനും, ട്രാൻസ്ഫറുകളും ഓർഡറുകളും നോക്കാനും, ഓർഡർ റദ്ദാക്കാനും, ഫീസ്, റീഫണ്ട്, ലോഗിൻ എന്നിവയെക്കുറിച്ചുള്ള ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകാനും എനിക്ക് കഴിയും. എപ്പോൾ വേണമെങ്കിലും ഒരാളോട് സംസാരിക്കാം.'),
          hi: v('नमस्ते, मैं Lumora सहायक हूँ। मैं आपके Lumora Wallet से पैसे भेज सकता हूँ, ट्रांसफर और ऑर्डर ट्रैक कर सकता हूँ, ऑर्डर रद्द कर सकता हूँ, और शुल्क, रिफंड व लॉगिन के सवालों के जवाब दे सकता हूँ। आप कभी भी किसी व्यक्ति से बात करने को कह सकते हैं।'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
      { id: 'KB-002', intentId: 'thanks', title: 'You’re welcome', tags: ['small talk'],
        variants: {
          en: v('You’re welcome! Is there anything else I can help with?'),
          es: v('¡De nada! ¿Te ayudo con algo más?'),
          ar: v('العفو! هل هناك شيء آخر أستطيع مساعدتك فيه؟'),
          ml: v('സന്തോഷം! മറ്റെന്തെങ്കിലും സഹായം വേണോ?'),
          hi: v('आपका स्वागत है! क्या मैं और कुछ मदद कर सकता हूँ?'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
      { id: 'KB-101', intentId: 'transfer_fees', title: 'Transfer fees and exchange rates', tags: ['wallet', 'transfers'],
        variants: {
          en: v('Each transfer from Lumora Wallet costs a flat {{fee}}. The exchange rate is shown on the review screen before you confirm, so you always see exactly what your recipient gets. Demo rates are fixed and are not live market rates.'),
          es: v('Cada transferencia desde Lumora Wallet cuesta una tarifa fija de {{fee}}. El tipo de cambio aparece en la pantalla de revisión antes de confirmar, así siempre ves cuánto recibe la otra persona. Las tasas de la demo son fijas, no son tasas reales del mercado.'),
          ar: v('كل تحويل من محفظة Lumora يكلف رسومًا ثابتة قدرها {{fee}}. يظهر سعر الصرف في شاشة المراجعة قبل التأكيد، لترى دائمًا ما سيستلمه المستفيد بالضبط. أسعار العرض التجريبي ثابتة وليست أسعار سوق حقيقية.'),
          ml: v('Lumora Wallet-ൽ നിന്നുള്ള ഓരോ ട്രാൻസ്ഫറിനും {{fee}} എന്ന നിശ്ചിത ഫീസ് ആണ്. സ്ഥിരീകരിക്കുന്നതിന് മുമ്പ് റിവ്യൂ സ്ക്രീനിൽ വിനിമയ നിരക്ക് കാണിക്കും. ഡെമോ നിരക്കുകൾ നിശ്ചിതമാണ്, യഥാർത്ഥ വിപണി നിരക്കുകളല്ല.'),
          hi: v('Lumora Wallet से हर ट्रांसफर पर {{fee}} का तय शुल्क लगता है। पुष्टि करने से पहले समीक्षा स्क्रीन पर विनिमय दर दिखती है, ताकि आप देख सकें कि पाने वाले को कितना मिलेगा। डेमो दरें तय हैं, असली बाज़ार दरें नहीं।'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
      { id: 'KB-102', intentId: 'refund_policy', title: 'Refunds and returns', tags: ['orders'],
        variants: {
          en: v('Cancelled orders are refunded to the original payment method within 3–5 business days. Unused items can be returned within 30 days of delivery; start a return from Orders → Return item.'),
          es: v('Los pedidos cancelados se reembolsan al método de pago original en 3 a 5 días hábiles. Los artículos sin usar se pueden devolver hasta 30 días después de la entrega desde Pedidos → Devolver artículo.'),
          hi: v('रद्द किए गए ऑर्डर का पैसा 3–5 कार्यदिवसों में मूल भुगतान तरीके पर लौट जाता है। बिना इस्तेमाल किया सामान डिलीवरी के 30 दिनों के भीतर Orders → Return item से लौटाया जा सकता है।'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
      { id: 'KB-103', intentId: 'reset_password', title: 'Signing in and resetting your password', tags: ['account', 'security'],
        variants: {
          en: v('On the sign-in screen, choose “Forgot password” and follow the link we email you. If your account is locked after several attempts, wait 15 minutes or ask for a person. We will never ask for your password or a one-time code in chat.'),
          es: v('En la pantalla de inicio de sesión, elige «¿Olvidaste tu contraseña?» y sigue el enlace del correo. Nunca te pediremos tu contraseña ni un código por chat.', DRAFT(t)),
          ar: v('في شاشة تسجيل الدخول اختر «نسيت كلمة المرور» واتبع الرابط الذي نرسله إلى بريدك. إذا قُفل حسابك بعد عدة محاولات، انتظر 15 دقيقة أو اطلب التحدث مع موظف. لن نطلب منك أبدًا كلمة المرور أو رمز التحقق في المحادثة.'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }, { at: t + DAY, actor: 'Content team (demo)', action: 'draft added', locale: 'es' }] },
      { id: 'KB-104', intentId: 'update_contact', title: 'Updating your phone number or email', tags: ['account'],
        variants: {
          en: v('Go to Profile → Contact details to change your phone number or email. For your security we send a confirmation code to the old phone number or email first. If you no longer have access to it, ask for a person and they will verify you another way.'),
          es: v('Ve a Perfil → Datos de contacto para cambiar tu teléfono o correo. Por seguridad, primero enviamos un código al teléfono o correo anterior. Si ya no tienes acceso, pide hablar con una persona y te verificará de otra forma.'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
      { id: 'KB-105', intentId: 'business_hours', title: 'When people are available', tags: ['support'],
        variants: {
          en: v('This assistant answers 24/7. Our support team works {{agentHours}}. If you ask for a person outside those hours, your request is queued with everything you have told me, so you won’t need to repeat yourself.'),
          es: v('Este asistente responde las 24 horas. Nuestro equipo trabaja {{agentHours}}. Si pides una persona fuera de ese horario, tu solicitud queda en cola con todo lo que me has contado, así no tendrás que repetirlo.'),
          ar: v('هذا المساعد يرد على مدار الساعة. يعمل فريق الدعم {{agentHours}}. إذا طلبت موظفًا خارج هذه الساعات، يُضاف طلبك إلى قائمة الانتظار مع كل ما أخبرتني به، فلن تحتاج إلى التكرار.'),
          ml: v('ഈ സഹായി 24 മണിക്കൂറും മറുപടി നൽകും. ഞങ്ങളുടെ ടീം {{agentHours}} ജോലി ചെയ്യുന്നു. ആ സമയത്തിന് പുറത്ത് ഒരാളെ ആവശ്യപ്പെട്ടാൽ, നിങ്ങൾ പറഞ്ഞതെല്ലാം ചേർത്ത് അഭ്യർത്ഥന ക്യൂവിൽ വയ്ക്കും, ആവർത്തിക്കേണ്ടതില്ല.'),
        },
        provenance: { source: 'seed', createdBy: 'Content team (demo)', createdAt: t }, history: [{ at: t, actor: 'Content team (demo)', action: 'created', locale: 'en' }] },
    ];
  }

  // Deterministic pseudo-random numbers so the simulated history is the same on every reset.
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /**
   * Simulated past conversations for Analytics and the inbox. Marked `simulated: true` and
   * labelled in the UI; they never feed the classifier.
   */
  function history(now) {
    const r = rng(42);
    const langs = ['en', 'en', 'en', 'es', 'es', 'ar', 'ar', 'ml-Latn', 'ml', 'hi', 'fr'];
    const outcomes = [
      ['transfer_fees', 'bot'], ['track_order', 'bot'], ['send_money', 'bot'], ['track_transfer', 'bot'], ['reset_password', 'bot'],
      ['business_hours', 'bot'], ['cancel_order', 'bot'], ['refund_policy', 'bot'], ['send_money', 'bot'], ['track_order', 'bot'],
      ['dispute', 'agent'], ['lost_card', 'agent'], ['human', 'agent'], [null, 'agent'], ['fraud', 'agent'], [null, 'agent'],
    ];
    const unresolved = [
      'Can I pay for an order with crypto?', 'Do you deliver to Iceland?', '¿Tienen tienda física en Madrid?',
      'هل يمكنني تغيير عملة المحفظة؟', 'Can my wallet earn interest?', 'Do you have a student discount?', 'Est-ce que je peux payer en plusieurs fois ?',
    ];
    const list = [];
    for (let i = 0; i < 48; i++) {
      const [intent, by] = outcomes[Math.floor(r() * outcomes.length)];
      const lang = langs[Math.floor(r() * langs.length)];
      const start = now - Math.floor(r() * 14 * DAY) - HOUR;
      const hour = new Date(start).getUTCHours();
      const afterHours = hour < 8 || hour >= 20 || [0, 6].includes(new Date(start).getUTCDay());
      const effectiveBy = lang === 'fr' ? 'agent' : by;
      const firstAgent = effectiveBy === 'agent' ? start + (afterHours ? (4 + Math.floor(r() * 9)) * HOUR : (2 + Math.floor(r() * 25)) * MIN) : null;
      const question = !intent && effectiveBy === 'agent' ? unresolved[Math.floor(r() * unresolved.length)] : null;
      list.push({
        id: 'H-' + String(1000 + i), customerId: null, customerName: 'Simulated customer', simulated: true,
        status: 'resolved', mode: effectiveBy === 'agent' ? 'human' : 'bot', lang, priority: intent === 'fraud' || intent === 'lost_card' ? 'urgent' : intent === 'dispute' ? 'high' : 'normal',
        createdAt: start, updatedAt: (firstAgent || start) + 10 * MIN, resolvedAt: (firstAgent || start) + 10 * MIN,
        firstBotResponseMs: 600 + Math.floor(r() * 900), firstAgentAt: firstAgent, afterHours,
        intentId: intent, resolvedBy: effectiveBy, unresolvedText: question,
        handoff: effectiveBy === 'agent' ? { reasonCode: lang === 'fr' ? 'unsupported_language' : intent ? 'high_risk' : 'low_confidence', at: start + 2000 } : null,
        messages: [],
      });
    }
    return list;
  }

  /** Live-looking demo tickets so the inbox is not empty. Also marked simulated. */
  function inboxSeed(now) {
    const mk = (o) => Object.assign({ simulated: true, mode: 'human', messages: [], unread: 1, assignee: null, pending: null, collect: null, vault: {} }, o);
    return [
      mk({
        id: 'C-0901', customerId: null, customerName: 'Diego M. (demo)', lang: 'es', status: 'queued', priority: 'high', createdAt: now - 50 * MIN, updatedAt: now - 48 * MIN, intentId: 'dispute',
        messages: [
          { id: 'm1', from: 'customer', text: 'Me cobraron dos veces el pedido SL-47110!! es la tercera vez que escribo', at: now - 50 * MIN, lang: 'es' },
          { id: 'm2', from: 'bot', kind: 'handoff', text: 'Siento mucho las molestias. Te paso con una persona del equipo; verá toda esta conversación, así no tendrás que repetir nada.', at: now - 50 * MIN + 1500, lang: 'es' },
        ],
        handoff: { at: now - 50 * MIN + 1500, reasonCode: 'high_risk', intentId: 'dispute', lang: 'es', priority: 'high',
          summary: 'Customer wrote in Spanish about a disputed charge. Says order SL-47110 was charged twice and this is the third time they have written. Mood: frustrated. The assistant did not answer because disputes always go to a person.',
          entities: { orderId: 'SL-47110' }, sentiment: { score: 0.95 } },
      }),
      mk({
        id: 'C-0902', customerId: null, customerName: 'Noura A. (demo)', lang: 'ar', status: 'assigned', assignee: 'u-omar', priority: 'urgent', createdAt: now - 25 * MIN, updatedAt: now - 22 * MIN, intentId: 'lost_card', unread: 0,
        messages: [
          { id: 'm1', from: 'customer', text: 'سرقت بطاقتي اليوم في السوق', at: now - 25 * MIN, lang: 'ar' },
          { id: 'm2', from: 'bot', kind: 'handoff', text: 'سأحوّلك الآن إلى موظف بشكل عاجل. سيرى هذه المحادثة كاملة.', at: now - 25 * MIN + 1500, lang: 'ar' },
          { id: 'm3', from: 'agent', author: 'Ultron', text: 'أنا ألترون من فريق الدعم. قمنا بإيقاف البطاقة مؤقتًا. هل تمت أي عمليات لم تقم بها؟', at: now - 22 * MIN, lang: 'ar' },
        ],
        firstAgentAt: now - 22 * MIN,
        handoff: { at: now - 25 * MIN + 1500, reasonCode: 'high_risk', intentId: 'lost_card', lang: 'ar', priority: 'urgent',
          summary: 'Customer wrote in Arabic that their card was stolen today at a market. Urgent: lost or stolen card.', entities: {}, sentiment: { score: 0 } },
      }),
      mk({
        id: 'C-0903', customerId: null, customerName: 'Ben T. (demo)', lang: 'en', status: 'open', priority: 'normal', createdAt: now - 12 * MIN, updatedAt: now - 12 * MIN, intentId: null,
        messages: [
          { id: 'm1', from: 'customer', text: 'Can I get my wallet balance paid out as a gift card?', at: now - 12 * MIN, lang: 'en' },
          { id: 'm2', from: 'bot', kind: 'handoff', text: 'I’m not sure about that one, so I’m passing you to a person. They will see this whole chat, so there’s no need to repeat anything.', at: now - 12 * MIN + 1500, lang: 'en' },
        ],
        handoff: { at: now - 12 * MIN + 1500, reasonCode: 'low_confidence', intentId: null, lang: 'en', priority: 'normal',
          summary: 'Customer wrote in English asking whether a wallet balance can be paid out as a gift card. The assistant was not confident (low match score), so a person should answer. Logged as an unresolved question.', entities: {}, sentiment: { score: 0 } },
      }),
    ];
  }

  function suggestionsSeed(now) {
    return [{
      id: 'S-0001', status: 'pending', convId: 'H-1018', locale: 'en', intentId: null, proposedBy: 'Jarvis', proposedAt: now - 2 * DAY,
      question: 'Do you deliver to Iceland?', answer: 'Yes. Orders to Iceland ship in 7–10 business days. Import duties are charged at delivery by the local carrier.',
      piiRemoved: [], history: [{ at: now - 2 * DAY, actor: 'Jarvis', action: 'proposed from a resolved conversation' }],
    }];
  }

  function createState(now) {
    return {
      version: SCHEMA_VERSION,
      createdAt: now,
      settings: defaultSettings(),
      users: USERS.map((u) => Object.assign({}, u)),
      currentUserId: 'u-maya',
      currentCustomerId: 'cu-sam',
      kb: {
        intents: INTENTS.map((i) => JSON.parse(JSON.stringify(Object.assign({ status: 'approved', source: 'seed' }, i)))),
        articles: articles(now),
        suggestions: suggestionsSeed(now),
      },
      customers: customers(now),
      conversations: inboxSeed(now).concat(history(now)),
      unresolved: [],
      audit: [{ at: now, actor: 'system', action: 'workspace.seeded', detail: 'Demo workspace created with fictional data' }],
      counters: { conv: 1000, msg: 1, card: 1, tx: 31000, sug: 2, art: 200, learned: 1 },
    };
  }

  /**
   * Generic off-topic phrasings (things Lumora support does not handle). The model compares each
   * message with these as a "none of the above" reference; if a message is closer to them than to
   * any real intent, it is not answered. Written from general categories, not from the test sets.
   */
  /**
   * Product boundary: subjects Lumora does not offer (it is a wallet, money transfers and an online shop).
   * A question about one of these goes to a person even when its wording resembles a supported topic
   * ("can you open a pension" looks like "when are you open"). Written from the product scope; terms
   * that also occur in supported questions ("phone number", "card", "account", "open") are left out.
   */
  const NOT_OFFERED = {
    pension: ['pension', 'retirement', 'jubilacion', 'معاش', 'تقاعد', 'पेंशन', 'रिटायरमेंट'],
    loan: ['loan', 'mortgage', 'borrow money', 'credit line', 'prestamo', 'hipoteca', 'قرض', 'تمويل عقاري', 'लोन', 'ऋण', 'कर्ज', 'kadam'],
    insurance: ['insurance', 'un seguro', 'seguro de', 'تأمين', 'बीमा'],
    investment: ['invest', 'investment', 'shares', 'stock market', 'stocks', 'mutual fund', 'bitcoin', 'crypto', 'cryptocurrency', 'inversion', 'invertir', 'criptomoneda', 'bolsa de valores', 'استثمار', 'اسهم', 'بيتكوين', 'निवेश', 'शेयर', 'म्यूचुअल फंड'],
    savings: ['savings account', 'fixed deposit', 'interest rate', 'with interest', 'cuenta de ahorro', 'plazo fijo', 'tasa de interes', 'حساب توفير', 'وديعة', 'बचत खाता', 'ब्याज', 'fd account'],
    jobs: ['job', 'job opening', 'career', 'careers', 'vacancy', 'hiring', 'internship', 'empleo', 'vacante', 'وظيفة', 'وظائف', 'नौकरी', 'joli'],
    phone_plans: ['phone plan', 'mobile plan', 'data plan', 'sim card', 'smartphone', 'sell phones', 'telefonos moviles', 'plan de datos', 'باقة', 'شريحة', 'मोबाइल प्लान', 'मोबाइल बेचते'],
    travel: ['flight', 'flights', 'hotel', 'hotels', 'vuelo', 'vuelos', 'فندق', 'طيران', 'होटल', 'फ्लाइट'],
    tax: ['tax return', 'taxes', 'impuestos', 'declaracion de la renta', 'ضرائب', 'ضريبة', 'टैक्स', 'आयकर'],
    general: ['weather', 'football', 'cricket', 'recipe', 'clima', 'futbol', 'receta', 'طقس', 'مباراة', 'मौसम', 'क्रिकेट', 'मैच'],
    // Version 5: home internet and other shops' orders ("reset my wifi router password", "a parcel from
    // another shop"), added after these were acted on in test set 3.
    home_internet: ['wifi', 'wi fi', 'router', 'modem', 'broadband', 'internet connection', 'internet provider', 'enrutador',
      'conexion a internet', 'واي فاي', 'راوتر', 'مودم', 'वाईफाई', 'वाई फाई', 'राउटर', 'ब्रॉडबैंड', 'വൈഫൈ', 'റൗട്ടർ'],
    other_merchants: ['another shop', 'other shop', 'another store', 'other store', 'different shop', 'different store',
      'another seller', 'other seller', 'another retailer', 'otra tienda', 'otro vendedor', 'متجر آخر', 'محل آخر',
      'दूसरी दुकान', 'दूसरे स्टोर', 'vere kada', 'vere shop', 'വേറെ കട'],
  };
  /** The version that added each subject, so earlier versions can be reproduced exactly. */
  const NOT_OFFERED_SINCE = { home_internet: 5, other_merchants: 5 };
  function notOfferedFor(version) {
    return Object.fromEntries(Object.entries(NOT_OFFERED).filter(([k]) => (NOT_OFFERED_SINCE[k] || 4) <= version));
  }

  const OFF_TOPIC = {
    en: ['what is the weather tomorrow', 'tell me something funny', 'who will win the match tonight', 'what is in the news today',
      'give me a recipe for dinner', 'help me with my homework', 'recommend a good movie', 'book me a flight to Dubai',
      'do you offer car insurance', 'can I get a mortgage', 'should I buy shares', 'what is the price of gold today',
      'how do I file my taxes', 'do you have a credit card with rewards', 'can you write a poem', 'what is the capital of France',
      'I need a doctor appointment', 'how do I learn to code'],
    es: ['qué tiempo hace hoy', 'cuéntame un chiste', 'quién ganó el partido', 'recomiéndame una película', 'tienen seguro de vida',
      'me dan una hipoteca', 'cómo invierto en bolsa', 'ayúdame con mis impuestos'],
    ar: ['كيف الطقس اليوم', 'احكي لي نكتة', 'من فاز بالمباراة', 'هل عندكم تأمين سيارات', 'أريد رهن عقاري', 'كيف أستثمر في الأسهم', 'ما سعر الذهب اليوم'],
    'ml-Latn': ['innu mazha undo', 'oru thamasha parayu', 'match aaru jayichu', 'insurance undo', 'veedu loan kittumo', 'share vaanganamo'],
    hi: ['आज मौसम कैसा है', 'कोई चुटकुला सुनाओ', 'मैच कौन जीता', 'क्या आप बीमा देते हैं', 'होम लोन मिलेगा क्या'],
  };

  BD.seed = { SCHEMA_VERSION, createState, defaultSettings, USERS, OFF_TOPIC, NOT_OFFERED, NOT_OFFERED_SINCE, notOfferedFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
