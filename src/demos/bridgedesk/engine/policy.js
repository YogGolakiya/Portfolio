/*
 * Deterministic routing policy. The model only proposes intents and match scores; these rules,
 * evaluated in a fixed order, decide what happens. Every threshold comes from Settings so it
 * can be tuned and audited, and each rule has an id shown in the agent's "Why this route" panel.
 *
 *   R1  Explicit request for a person              -> hand off
 *   R2  Configured high-risk intent (fraud, lost card, dispute ...) -> hand off, regardless of score
 *   R3  Frustration at or above the hand-off level   -> hand off, priority raised
 *   R4  Language cannot be read or answered          -> honest fallback offer or person
 *   R5  High band and a clear lead over the runner-up -> answer / task / lookup
 *   R6  Medium band, or high band with a narrow lead  -> clarify between the top two
 *   R8  Asks about a subject Lumora does not offer    -> hand off as out of scope, regardless of score
 *   R7  Low band, or closer to off-topic examples     -> hand off and log as unresolved
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  const DEFAULT_POLICY = {
    // Tuned on the development set for the default 'blend' scorer (docs/EVALUATION.md); the
    // reported results come from a separate test set written after these were fixed.
    answerMin: 0.48,        // high band starts here
    clarifyMin: 0.28,       // medium band starts here; below is low
    minMargin: 0.05,        // top score must beat the runner-up by this much to act without asking
    riskMin: 0.3,           // a high-risk intent this likely is treated as high-risk
    frustrationEmpathy: 0.35,
    frustrationHandoff: 0.6,
    confirmTtlMin: 5,       // review cards expire after this many minutes
  };

  const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

  function raise(p, steps) {
    const i = PRIORITIES.indexOf(p);
    return PRIORITIES[Math.min(PRIORITIES.length - 1, Math.max(0, i) + (steps || 1))];
  }

  function maxPriority(a, b) {
    return PRIORITIES.indexOf(a) >= PRIORITIES.indexOf(b) ? a : b;
  }

  function band(score, policy) {
    const p = Object.assign({}, DEFAULT_POLICY, policy);
    if (score >= p.answerMin) return 'high';
    if (score >= p.clarifyMin) return 'medium';
    return 'low';
  }

  /** Keyword overrides on normalised tokens: a few phrases always count as high-risk or a request for a person. */
  function keywordRisk(tokens) {
    const has = (t) => tokens.includes(t);
    if (has('fraud')) return 'fraud';
    if (has('lost') && has('card')) return 'lost_card';
    if (has('human') && (has('talk') || tokens.length <= 2)) return 'human';
    return null;
  }

  /** Validate a policy object from the Settings form. Returns a list of error keys. */
  function validate(p) {
    const errors = [];
    const inUnit = (v) => typeof v === 'number' && !Number.isNaN(v) && v >= 0 && v <= 1;
    for (const k of ['answerMin', 'clarifyMin', 'minMargin', 'riskMin', 'frustrationEmpathy', 'frustrationHandoff']) {
      if (!inUnit(p[k])) errors.push({ field: k, key: 'err.range01' });
    }
    if (inUnit(p.answerMin) && inUnit(p.clarifyMin) && p.clarifyMin >= p.answerMin) errors.push({ field: 'clarifyMin', key: 'err.clarifyBelowAnswer' });
    if (inUnit(p.frustrationEmpathy) && inUnit(p.frustrationHandoff) && p.frustrationEmpathy > p.frustrationHandoff) errors.push({ field: 'frustrationEmpathy', key: 'err.empathyBelowHandoff' });
    if (!(Number.isInteger(p.confirmTtlMin) && p.confirmTtlMin >= 1 && p.confirmTtlMin <= 60)) errors.push({ field: 'confirmTtlMin', key: 'err.ttlRange' });
    return errors;
  }

  /**
   * @param {object} input
   *   ranked       [{intent, score}] from the classifier, best first
   *   intents      map id -> intent definition ({kind, risk})
   *   sentiment    {score}
   *   riskKeyword  intent id forced by a deterministic keyword rule, or null
   *   language     {code, usable}
   *   settings     full settings (policy + riskIntents)
   */
  function decide(input) {
    const settings = input.settings || {};
    const p = Object.assign({}, DEFAULT_POLICY, settings.policy);
    const risk = settings.riskIntents || {};
    const ranked = input.ranked || [];
    const top = ranked[0] || { intent: null, score: 0 };
    const second = ranked[1] || { intent: null, score: 0 };
    const margin = Math.round((top.score - second.score) * 1000) / 1000;
    const mood = (input.sentiment && input.sentiment.score) || 0;
    const frustrated = mood >= p.frustrationHandoff;
    const empathy = mood >= p.frustrationEmpathy;
    const base = { score: top.score, band: band(top.score, p), margin, frustrated, empathy, candidates: ranked.slice(0, 3) };
    const out = (route, intentId, ruleId, priority, extra) =>
      Object.assign({}, base, { route, intentId, rule: ruleId, priority: frustrated ? raise(priority || 'normal') : priority || 'normal' }, extra);

    // R1: explicit request for a person.
    if (risk.human && (input.riskKeyword === 'human' || (top.intent === 'human' && top.score >= p.riskMin))) {
      return out('handoff', 'human', 'R1', risk.human, { reasonCode: 'asked_for_person' });
    }

    // R2: configured high-risk intents go to a person regardless of how confident the model is.
    const riskIntent = input.riskKeyword && risk[input.riskKeyword]
      ? input.riskKeyword
      : top.intent && risk[top.intent] && top.intent !== 'human' && top.score >= p.riskMin ? top.intent : null;
    if (riskIntent) {
      return out('handoff', riskIntent, 'R2', risk[riskIntent], { reasonCode: 'high_risk', riskLevel: risk[riskIntent] });
    }

    // R3: frustrated customers reach a person early, at a raised priority.
    if (frustrated) {
      return Object.assign({}, base, { route: 'handoff', intentId: top.intent, rule: 'R3', priority: 'high', reasonCode: 'frustrated' });
    }

    // R4: a language we cannot read or answer.
    if (input.language && input.language.usable === false) {
      return out('unsupported', null, 'R4', 'normal', { reasonCode: 'unsupported_language' });
    }

    // R8: a subject outside the product (pensions, loans, jobs ...). Word matches are not trusted here,
    // except a confident match to an answer a reviewer approved through the learning queue.
    const intentsById = input.intents || {};
    const learnedMatch = top.intent && intentsById[top.intent] && intentsById[top.intent].source === 'learned' && top.score >= p.answerMin;
    if (input.notOffered && !learnedMatch) {
      return out('handoff', null, 'R8', 'normal', { reasonCode: 'out_of_scope', notOffered: input.notOffered });
    }

    // R7 (off topic): the message is closer to the generic off-topic examples than to any intent.
    if (input.offTopic != null && input.offTopic > top.score) {
      return out('handoff', null, 'R7', 'normal', { reasonCode: 'out_of_scope', offTopic: input.offTopic });
    }

    const def = (input.intents || {})[top.intent] || {};

    // Small talk never needs clarifying.
    if (def.kind === 'smalltalk' && top.score >= p.clarifyMin) return out('smalltalk', top.intent, 'R5', 'low');

    // R5: confident and clearly ahead.
    if (base.band === 'high' && margin >= p.minMargin) {
      const route = def.kind === 'task' ? 'task' : def.kind === 'lookup' ? 'lookup' : def.kind === 'handoff' ? 'handoff' : 'answer';
      return out(route, top.intent, 'R5', 'normal', route === 'handoff' ? { reasonCode: 'needs_person' } : {});
    }

    // R6: plausible but not certain, or two intents too close to call.
    if (base.band !== 'low' && second.intent) {
      return out('clarify', top.intent, 'R6', 'normal', { options: [top.intent, second.intent] });
    }

    // R7: not confident. A person answers and the question is logged for learning.
    return out('handoff', top.intent, 'R7', 'normal', { reasonCode: 'low_confidence' });
  }

  /**
   * The only hand-offs that may offer to freeze a card: a high-risk hand-off (rule R2) whose topic is
   * fraud or a lost or stolen card. Low-confidence, out-of-scope and workflow hand-offs never qualify.
   */
  /**
   * Returns the first subject from `subjects` ({ subject: [terms] }) that the text mentions, or null.
   * Latin-script terms match whole words (plural -s/-es allowed); other scripts match at a word start,
   * so attached endings (قرضا) still count.
   */
  const subjectCache = new WeakMap();
  const dash = (x) => x.replace(/[\u2010-\u2015\u2212-]+/g, ' ');
  function notOfferedSubject(text, subjects) {
    if (!subjects || !text) return null;
    let compiled = subjectCache.get(subjects);
    if (!compiled) {
      const fold = BD.nlp ? BD.nlp.fold : (x) => String(x).toLowerCase();
      const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Hyphens and dashes count as spaces: "wi-fi", "wi‑fi" and "wi fi" are the same word.
      compiled = Object.entries(subjects).map(([subject, terms]) => ({
        subject,
        re: new RegExp(terms.map((t) => {
          const ft = dash(fold(t));
          const f = esc(ft);
          if (/^[a-z0-9 ]+$/.test(ft)) return '(?:^|[^\\p{L}\\p{N}])' + f + '(?:e?s)?(?![\\p{L}\\p{N}])';
          // Arabic attaches the article and one-letter conjunctions/prepositions to the word: "الراوتر", "والقرض".
          if (/^\p{Script=Arabic}/u.test(ft) && !/^ال/.test(ft)) return '(?:^|[^\\p{L}\\p{N}])(?:[وفبلك]?ال|[وفبلك])?' + f;
          return '(?:^|[^\\p{L}\\p{N}])' + f;
        }).join('|'), 'u'),
      }));
      subjectCache.set(subjects, compiled);
    }
    const folded = dash((BD.nlp ? BD.nlp.fold : (x) => String(x).toLowerCase())(text));
    const hit = compiled.find((c) => c.re.test(folded));
    return hit ? hit.subject : null;
  }

  function protectAllowed(handoff) {
    return !!(handoff && handoff.reasonCode === 'high_risk' && ['fraud', 'lost_card'].includes(handoff.intentId));
  }

  /**
   * Understanding one customer message: language, normalisation, intent ranking, product boundary,
   * mood and risk words. The chat engine and the evaluator both call this and routeInput(), so the
   * model report scores exactly the routing the live chat uses (a test sends every evaluation
   * message through the engine and compares).
   *   ctx.provider     the NLP provider (BD.nlp)
   *   ctx.settings     workspace settings
   *   ctx.fallbackLang language to assume when detection is unsure (the conversation's, else the default)
   *   ctx.scopeList    false = no product boundary (versions 2–3); a subject map = that list; default = current
   */
  function understand(nlpText, ctx) {
    const settings = ctx.settings;
    const det = BD.languages.detect(nlpText);
    let lang = det.lang;
    let remembered = false;
    if (lang === 'und' || det.confidence === 'low') {
      lang = ctx.fallbackLang || settings.fallbackLocale || 'en';
      remembered = true;
    }
    const reg = BD.languages.get(lang, settings);
    const norm = ctx.provider.normalize(nlpText);
    const cls = ctx.provider.classify(norm.tokens);
    const list = ctx.scopeList === false ? null : (ctx.scopeList && typeof ctx.scopeList === 'object' ? ctx.scopeList : BD.seed.NOT_OFFERED);
    return {
      det, lang, remembered, usable: !!(reg && reg.enabled && reg.caps.textInput),
      tokens: norm.tokens, normalized: norm.normalized,
      ranked: cls.ranked, offTopic: cls.offTopic, coverage: cls.coverage, unknownWords: cls.unknownWords,
      notOffered: list ? notOfferedSubject(nlpText, list) : null,
      sentiment: ctx.provider.sentiment(nlpText),
      riskKeyword: keywordRisk(norm.tokens),
    };
  }

  /** The decide() input for an understood message. */
  function routeInput(a, intents, settings) {
    return {
      ranked: a.ranked, offTopic: a.offTopic, notOffered: a.notOffered, intents, sentiment: a.sentiment, riskKeyword: a.riskKeyword,
      language: { code: a.lang, usable: a.usable }, settings,
    };
  }

  BD.policy = { DEFAULT_POLICY, PRIORITIES, band, decide, validate, raise, maxPriority, keywordRisk, protectAllowed, notOfferedSubject, understand, routeInput };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
