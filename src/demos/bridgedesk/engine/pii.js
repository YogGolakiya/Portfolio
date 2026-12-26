/*
 * Personal-data detection and masking. Runs BEFORE any NLP, storage or logging.
 *
 * - Secrets (payment card numbers, CVV, one-time codes, PINs, passwords) are removed and never stored.
 * - Other personal data (email, phone, IBAN/account numbers, government IDs) is masked for display.
 *   The original value is returned only so the engine can keep it in a role-restricted vault
 *   with a retention limit; it never reaches knowledge, analytics or summaries.
 * - `nlpText` replaces every finding with a neutral token so digits in a phone number are never
 *   mistaken for an amount.
 * Each pattern can be switched off in Settings → Privacy.
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  function luhn(digits) {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = digits.charCodeAt(i) - 48;
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  const last = (s, n) => s.replace(/\D/g, '').slice(-n);

  // Words that follow "password" or "password is" in ordinary questions ("my password is not working",
  // "password reset"). They are not secrets and must not be removed.
  const NOT_A_PASSWORD = new Set(['not', 'wrong', 'incorrect', 'invalid', 'expired', 'locked', 'blocked', 'correct', 'right', 'the',
    'my', 'a', 'an', 'too', 'still', 'no', 'reset', 'change', 'changed', 'forgotten', 'missing', 'required', 'weak', 'same', 'different',
    'and', 'or', 'but', 'for', 'to', 'with', 'please', 'help', 'incorrecta', 'incorrecto', 'correcta', 'mal', 'caducada', 'bloqueada',
    'la', 'el', 'mi', 'muy', 'nahi', 'नहीं', 'गलत', 'لا', 'خطأ', 'غلط']);
  /**
   * Is the word after a password keyword the password itself? After ":" or "=" always. After "is" unless
   * it is an ordinary word. With nothing in between, only if it looks like a password (a digit or symbol).
   */
  function passwordValue(m, groups) {
    const sep = (groups[1] || '').trim();
    const v = String(groups[2] || '').replace(/[.,!?;:)\]}'"’”؟।]+$/u, '');
    if (!v) return false;
    if (sep === ':' || sep === '=') return true;
    if (sep) return !NOT_A_PASSWORD.has(v.toLowerCase());
    return v.length >= 4 && !NOT_A_PASSWORD.has(v.toLowerCase()) && /[\d\p{S}\p{P}]/u.test(v) && /[\p{L}\d]/u.test(v);
  }

  // Order matters: secrets first, then structured IDs, then generic numbers.
  const PATTERNS = [
    { type: 'password', label: 'Password', secret: true,
      re: /\b(password|passcode|passwd|contraseña|mot de passe)\s*(is|es|est|:|=)?\s*(\S+)/giu,
      test: passwordValue, mask: () => '[password removed]' },
    { type: 'password', label: 'Password', secret: true,
      re: /(كلمة\s?(?:ال)?(?:مرور|سر)|पासवर्ड)\s*(:|=|है|هي|هو)?\s*(\S+)/gu,
      test: passwordValue, mask: () => '[password removed]' },
    { type: 'cvv', label: 'Card security code', secret: true,
      re: /\b(cvv2?|cvc|security code)\D{0,8}(\d{3,4})\b/gi,
      mask: () => '[security code removed]' },
    { type: 'otp', label: 'One-time code or PIN', secret: true,
      re: /(\b(?:otp|one[- ]time(?: code| password)?|verification code|code|pin|código|codigo)\b|رمز(?:\s?التحقق)?|कोड|ഒടിപി)\D{0,14}?(\d{4,8})\b/giu,
      mask: () => '[code removed]' },
    { type: 'card', label: 'Payment card number', secret: true,
      re: /\b(?:\d[ -]?){12,18}\d\b/g,
      test: (m) => { const d = m.replace(/\D/g, ''); return d.length >= 13 && d.length <= 19 && luhn(d); },
      mask: () => '[card number removed]' },
    { type: 'govId', label: 'Government ID', secret: false,
      re: /\b(?:\d{3}-\d{2}-\d{4}|\d{4}\s\d{4}\s\d{4}|784-?\d{4}-?\d{7}-?\d|[A-Z]{1,2}\d{6,8})\b/g,
      mask: () => '[ID ••••]' },
    { type: 'iban', label: 'Bank account (IBAN)', secret: false,
      re: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/g,
      mask: (m) => m.slice(0, 2) + '•• •••• ' + last(m, 4) },
    { type: 'email', label: 'Email address', secret: false,
      re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      mask: (m) => { const [u, d] = m.split('@'); const tld = d.slice(d.lastIndexOf('.')); return u[0] + '•••@' + d[0] + '•••' + tld; } },
    { type: 'phone', label: 'Phone number', secret: false,
      re: /\+?\d[\d\s().-]{6,}\d/g,
      test: (m) => {
        if (/^\s*\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\s*$|^\s*\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\s*$/.test(m)) return false; // dates
        const n = m.replace(/\D/g, '').length;
        return n >= 8 && n <= 15;
      },
      mask: (m) => '••• ••' + last(m, 2) },
    { type: 'account', label: 'Account number', secret: false,
      re: /\b\d{9,18}\b/g,
      mask: (m) => '•••• ' + last(m, 4) },
  ];

  const TYPES = [...new Set(PATTERNS.map((p) => p.type))];

  /**
   * @param {string} text
   * @param {object} [enabled] map of type -> boolean from settings.privacy.patterns
   */
  function scan(text, enabled) {
    let masked = String(text == null ? '' : text);
    let nlpText = masked;
    const findings = [];
    for (const p of PATTERNS) {
      if (enabled && enabled[p.type] === false) continue;
      const replaceIn = (src, forNlp) => src.replace(p.re, (...args) => {
        const m = args[0];
        const groups = args.slice(1, args.findIndex((x) => typeof x === 'number'));
        const value = groups.length >= 2 ? groups[groups.length - 1] : null;
        if (m.includes('⟦') || m.includes('[')) return m;
        if (p.test && !p.test(m, groups)) return m;
        if (!forNlp) {
          const shown = p.mask(m);
          findings.push({ type: p.type, label: p.label, secret: p.secret, masked: shown, value: p.secret ? undefined : m.trim() });
          // Keep the keyword ("my code is") readable; only the value is replaced.
          if (p.secret && typeof groups[0] === 'string' && typeof value === 'string') {
            return m.slice(0, m.lastIndexOf(value)) + shown;
          }
          return shown;
        }
        return ' ⟦' + p.type + '⟧ ';
      });
      masked = replaceIn(masked, false);
      nlpText = replaceIn(nlpText, true);
    }
    return { masked, nlpText: nlpText.replace(/\s+/g, ' ').trim(), findings, hasSecret: findings.some((f) => f.secret) };
  }

  /** True if text still contains something that looks like personal data. Used as a gate before saving knowledge. */
  function containsPii(text, enabled) {
    return scan(text, enabled).findings.length > 0;
  }

  BD.pii = { scan, containsPii, TYPES, luhn };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
