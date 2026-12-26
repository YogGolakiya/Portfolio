/*
 * BridgeDesk workflow engine: Listen → Understand → Decide → Answer or act → Hand off → Learn.
 *
 * Pure JavaScript over a plain state object (see seed.js), so the same code runs in the browser
 * and in Node tests. The UI calls these functions and re-renders on the `change` event.
 *
 * Safety rules enforced here (not in the UI):
 *   - Personal data is masked before anything is analysed, stored or shown; secrets are never kept.
 *   - Consequential actions run only after an explicit confirmation of the latest review card,
 *     in the same conversation, before it expires. Anything else voids the card.
 *   - High-risk topics and explicit requests go to a person regardless of match score.
 *   - Answers come only from approved knowledge in the reply language; otherwise the customer is
 *     asked whether to use the fallback language or reach a person.
 *   - The knowledge base changes only when an authorised reviewer approves a PII-screened suggestion.
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});
  const U = BD.util;

  const MAX_LEN = 1000;
  const PERMS = {
    agent: ['reply', 'assign', 'resolve', 'propose', 'draft'],
    supervisor: ['reply', 'assign', 'resolve', 'propose', 'draft', 'review', 'reveal', 'workflows.edit'],
    admin: ['reply', 'assign', 'resolve', 'propose', 'draft', 'review', 'reveal', 'settings', 'reset', 'workflows.edit', 'workflows.publish'],
  };

  const AFFIRM = new Set([
    'yes', 'yes please', 'confirm', 'confirmed', 'yes confirm', 'i confirm', 'send it', 'yes send it', 'go ahead', 'proceed', 'do it', 'yes do it',
    'si', 'si confirmo', 'confirmar', 'confirmo', 'adelante', 'envialo', 'hazlo', 'si envialo',
    'نعم', 'اكد', 'تاكيد', 'موافق', 'نعم اكد', 'ايوه', 'نعم ارسل',
    'sheri', 'sari', 'athe', 'uvvu', 'sheri ayakku', 'ശരി', 'അതെ', 'ഉവ്വ്',
    'हाँ', 'हां', 'हाँ भेजो', 'हां भेजो', 'पुष्टि करें', 'पुष्टि', 'haan',
  ]);
  const NEGATE = new Set([
    'no', 'nope', 'cancel', 'stop', 'dont', 'do not', 'dont send', 'no thanks', 'no cancel', 'cancel it',
    'cancelar', 'cancela', 'no gracias', 'detener', 'no lo hagas',
    'لا', 'الغاء', 'توقف', 'لا شكرا', 'لا تفعل',
    'venda', 'vendaa', 'illa', 'വേണ്ട', 'ഇല്ല',
    'नहीं', 'नही', 'रद्द', 'मत भेजो', 'रद्द करें',
  ]);

  function createEngine(state, opts) {
    const options = opts || {};
    const clock = options.clock || U.createClock();
    const provider = options.provider || BD.nlp.createLocalProvider();
    const adapters = options.adapters || BD.adapters.createMockAdapters(() => state, clock);
    const listeners = new Set();
    const S = () => state.settings;
    const now = () => clock.now();

    function emit(type, detail) {
      for (const fn of listeners) {
        try { fn({ type, detail }); } catch (e) { /* a listener must never break the engine */ }
      }
    }

    function nextId(counter, prefix) {
      state.counters[counter] = (state.counters[counter] || 0) + 1;
      return prefix + '-' + String(state.counters[counter]).padStart(4, '0');
    }

    function audit(actor, action, detail) {
      state.audit.push({ at: now(), actor, action, detail: detail || '' });
      if (state.audit.length > 500) state.audit.splice(0, state.audit.length - 500);
    }

    // ---------------------------------------------------------------- lookups
    const intentMap = () => Object.fromEntries(state.kb.intents.map((i) => [i.id, i]));
    const intentById = (id) => state.kb.intents.find((i) => i.id === id) || null;
    const articleForIntent = (intent) => (intent && intent.articleId ? state.kb.articles.find((a) => a.id === intent.articleId) : null) || null;
    const conversation = (id) => state.conversations.find((c) => c.id === id) || null;
    const customerOf = (conv) => state.customers.find((c) => c.id === conv.customerId) || null;
    const userById = (id) => state.users.find((u) => u.id === id) || null;
    const can = (userId, perm) => { const u = userById(userId); return !!u && (PERMS[u.role] || []).includes(perm); };

    function retrain() {
      const approved = state.kb.intents.filter((i) => i.status === 'approved');
      const stats = provider.train(approved, state.kb.offTopic || BD.seed.OFF_TOPIC);
      if (BD.languages.trainProfiles) BD.languages.trainProfiles(approved);
      emit('retrained', stats);
      return stats;
    }

    // ---------------------------------------------------------------- hours
    const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    function scheduleOpenAt(ts) {
      const bh = S().businessHours;
      let parts;
      try {
        parts = new Intl.DateTimeFormat('en-US', { timeZone: bh.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ts));
      } catch (e) {
        parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ts));
      }
      const get = (t) => (parts.find((p) => p.type === t) || {}).value;
      const day = DAYS[get('weekday')];
      const hm = (get('hour') === '24' ? '00' : get('hour')) + ':' + get('minute');
      return bh.days.includes(day) && hm >= bh.open && hm < bh.close;
    }
    function isOpen(ts) {
      const sim = S().simulateHours;
      if (sim === 'open') return true;
      if (sim === 'closed') return false;
      return scheduleOpenAt(ts == null ? now() : ts);
    }
    /** Next time the team is scheduled to be available (after the current window when simulating "closed"). */
    function nextOpen(from) {
      const step = 15 * 60000;
      let t = from == null ? now() : from;
      if (S().simulateHours === 'closed') { let n = 0; while (scheduleOpenAt(t) && n++ < 200) t += step; }
      for (let i = 0; i < 8 * 96; i++, t += step) if (scheduleOpenAt(t)) return t - (t % step);
      return null;
    }

    // ---------------------------------------------------------------- language helpers
    function replyLocale(conv, lang) {
      if (conv.prefLang) return conv.prefLang;
      return BD.languages.replyLocaleFor(lang, S());
    }
    const chatLocale = (loc) => (loc && BD.i18n.hasChat(loc) ? loc : S().fallbackLocale);
    const chat = (loc, key, vars) => BD.i18n.chat(chatLocale(loc), key, vars);
    const langName = (code, inLoc) => BD.i18n.languageName(code, inLoc);
    const intlLocale = (loc) => { const l = BD.languages.get(loc); return l ? l.locale : 'en'; };
    const money = (v, cur, loc) => U.money(v, cur, intlLocale(loc));

    function formatWhen(ts, loc) {
      return U.dateTime(ts, intlLocale(loc), { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: S().businessHours.timezone, timeZoneName: 'short' });
    }

    function agentHoursText(loc) {
      const bh = S().businessHours;
      const base = Date.UTC(2024, 0, 7); // a Sunday
      let fmt;
      try { fmt = new Intl.DateTimeFormat(intlLocale(loc), { weekday: 'long', timeZone: 'UTC' }); } catch (e) { fmt = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }); }
      const names = [...bh.days].sort().map((d) => fmt.format(new Date(base + d * 86400000)));
      const days = names.length > 2 && bh.days.length === bh.days[bh.days.length - 1] - bh.days[0] + 1 ? names[0] + '–' + names[names.length - 1] : names.join(', ');
      return days + ', ' + bh.open + '–' + bh.close + ' (' + bh.timezone + ')';
    }

    function renderBody(body, loc) {
      return String(body)
        .replace(/\{\{fee\}\}/g, money(S().pricing.fee, S().pricing.walletCurrency, loc))
        .replace(/\{\{agentHours\}\}/g, agentHoursText(loc));
    }

    // ---------------------------------------------------------------- messages
    function addMessage(conv, msg) {
      msg.id = nextId('msg', 'm');
      msg.at = now();
      conv.messages.push(msg);
      conv.updatedAt = msg.at;
      return msg;
    }
    function bot(conv, loc, kind, text, data) {
      const m = addMessage(conv, { from: 'bot', kind, text, lang: chatLocale(loc), data: data || null });
      if (conv.firstBotAt == null) conv.firstBotAt = m.at;
      return m;
    }
    const lastBotMessage = (conv) => { for (let i = conv.messages.length - 1; i >= 0; i--) if (conv.messages[i].from === 'bot') return conv.messages[i]; return null; };

    // ---------------------------------------------------------------- conversations
    function activeConversation(customerId) {
      const list = state.conversations.filter((c) => c.customerId === customerId && !c.simulated);
      const open = list.filter((c) => c.status !== 'resolved').sort((a, b) => b.updatedAt - a.updatedAt)[0];
      return open || list.sort((a, b) => b.updatedAt - a.updatedAt)[0] || startConversation(customerId);
    }

    function startConversation(customerId) {
      const cust = state.customers.find((c) => c.id === customerId);
      if (!cust) throw new Error('Unknown customer');
      const conv = {
        id: nextId('conv', 'C'), customerId, customerName: cust.name, simulated: false,
        status: 'bot', mode: 'bot', lang: null, prefLang: null, priority: 'low', assignee: null, unread: 0,
        createdAt: now(), updatedAt: now(), messages: [], pending: null, collect: null, clarify: null,
        fallbackAccepted: null, handoff: null, vault: {}, intentId: null, outcomes: [],
      };
      state.conversations.unshift(conv);
      audit('system', 'conversation.started', conv.id);
      emit('change', { convId: conv.id });
      return conv;
    }

    /** Customer picks a reply language explicitly. Remembered on the customer profile. */
    function setPreferredLanguage(convId, code) {
      const conv = conversation(convId);
      const cust = conv && customerOf(conv);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!code || code === 'auto') { conv.prefLang = null; if (cust) cust.prefLangLocked = false; emit('change', { convId }); return { ok: true }; }
      const reg = BD.languages.get(code, S());
      if (!reg || !reg.enabled || !reg.caps.response) return { ok: false, error: 'not_supported' };
      conv.prefLang = code;
      if (cust) { cust.prefLang = code; cust.prefLangLocked = true; }
      emit('change', { convId });
      return { ok: true };
    }

    // ---------------------------------------------------------------- understand
    const keywordRisk = BD.policy.keywordRisk;

    // Shared with the evaluator (BD.policy.understand / routeInput), so the model report scores this routing.
    function analyze(nlpText, conv) {
      const cust = customerOf(conv);
      const a = BD.policy.understand(nlpText, { provider, settings: S(), fallbackLang: conv.lang || (cust && cust.prefLang) || S().fallbackLocale });
      a.entities = provider.entities(nlpText, { contacts: cust ? cust.contacts : [] });
      return a;
    }

    function decide(a) {
      return BD.policy.decide(BD.policy.routeInput(a, intentMap(), S()));
    }

    function safeEntities(entities, cust, loc) {
      const out = {};
      if (entities.amount) out.amount = entities.amount.currency ? money(entities.amount.value, entities.amount.currency, loc || 'en') : String(entities.amount.value);
      if (entities.recipient && cust) {
        const c = cust.contacts.find((x) => x.id === entities.recipient.id);
        if (c) out.recipient = c.name + ' (' + (c.relation.en || '') + ')';
      }
      if (entities.orderId) out.orderId = entities.orderId;
      return out;
    }

    function buildTrace(a, d, mode, piiTypes, cust) {
      const p = Object.assign({}, BD.policy.DEFAULT_POLICY, S().policy);
      const im = intentMap();
      return {
        provider: provider.id,
        mode,
        lang: { code: a.lang, detected: a.det.lang, script: a.det.script, confidence: a.det.confidence, mixed: a.det.mixed, reason: a.det.reason, remembered: a.remembered, usable: a.usable },
        normalized: a.normalized,
        coverage: a.coverage,
        unknownWords: a.unknownWords.slice(0, 6),
        candidates: a.ranked.slice(0, 3).map((r) => ({ intent: r.intent, label: (im[r.intent] && im[r.intent].label.en) || r.intent, score: r.score, band: BD.policy.band(r.score, p) })),
        entities: safeEntities(a.entities, cust),
        sentiment: { score: a.sentiment.score, reasons: a.sentiment.reasons },
        risk: a.riskKeyword,
        pii: piiTypes,
        decision: d ? { rule: d.rule, route: d.route, reasonCode: d.reasonCode || null, priority: d.priority, band: d.band, margin: d.margin, intentId: d.intentId || null, notOffered: d.notOffered || null } : null,
        thresholds: { answerMin: p.answerMin, clarifyMin: p.clarifyMin, minMargin: p.minMargin, riskMin: p.riskMin, frustrationHandoff: p.frustrationHandoff },
      };
    }

    // ---------------------------------------------------------------- listen (customer message)
    function receive(convId, rawText, opts2) {
      const o = opts2 || {};
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      const text = U.clean(rawText);
      if (!text) return { ok: false, error: 'empty_error' };
      if (text.length > MAX_LEN) return { ok: false, error: 'too_long', vars: { max: MAX_LEN } };

      const before = conv.messages.length;
      const lastBot = lastBotMessage(conv);
      if (conv.status === 'resolved') { conv.status = 'bot'; conv.mode = 'bot'; conv.reopenedAt = now(); audit('customer', 'conversation.reopened', conv.id); }

      // Privacy first: nothing below sees the raw text.
      const scan = BD.pii.scan(text, S().privacy.patterns);
      const piiRefs = scan.findings.map((f) => {
        const ref = { type: f.type, masked: f.masked, secret: f.secret };
        if (!f.secret) { const vid = nextId('vault', 'V'); conv.vault[vid] = { type: f.type, value: f.value, at: now() }; ref.vaultId = vid; }
        return ref;
      });
      const msg = addMessage(conv, { from: 'customer', text: scan.masked, source: o.source || 'text', pii: piiRefs });
      const cust = customerOf(conv);
      const a = analyze(scan.nlpText, conv);
      msg.lang = a.lang;
      if (!a.remembered) conv.lang = a.lang;
      if (!conv.lang) conv.lang = a.lang;
      if (cust) cust.lastLang = conv.lang;
      const piiTypes = scan.findings.map((f) => f.type);

      const loc0 = replyLocale(conv, a.lang) || S().fallbackLocale;
      if (scan.hasSecret) {
        const items = [...new Set(scan.findings.filter((f) => f.secret).map((f) => chat(loc0, 'item_' + f.type)))];
        bot(conv, loc0, 'notice', chat(loc0, 'secret_removed', { items: items.join(' ' + chat(loc0, 'and') + ' ') }));
        audit('assistant', 'privacy.secret_removed', conv.id + ': ' + [...new Set(piiTypes)].join(', '));
      }

      // A person owns the conversation: the assistant stays quiet, except to handle the
      // customer's reply to a protective-action card, and keeps the analysis for the agent.
      if (conv.mode === 'human') {
        const d = decide(a);
        msg.trace = buildTrace(a, d, 'human', piiTypes, cust);
        let handled = false;
        if (conv.pending) handled = handlePendingReply(conv, msg, text, a, lastBot, true);
        if (!handled && ['R1', 'R2', 'R3'].includes(d.rule)) {
          const raised = BD.policy.maxPriority(conv.priority || 'low', d.priority);
          if (raised !== conv.priority) { conv.priority = raised; audit('assistant', 'conversation.priority_raised', conv.id + ' → ' + raised + ' (' + d.rule + ')'); }
        }
        conv.unread = (conv.unread || 0) + 1;
        return finish(conv, before, msg);
      }

      let done = false;
      if (conv.pending) done = handlePendingReply(conv, msg, text, a, lastBot, false);
      if (!done && conv.collect) done = handleCollect(conv, msg, text, a, piiTypes);
      if (!done) route(conv, msg, a, null, piiTypes);
      return finish(conv, before, msg);
    }

    function finish(conv, before, msg) {
      emit('change', { convId: conv.id });
      return { ok: true, conv, message: msg, added: conv.messages.slice(before + 1) };
    }

    // ---------------------------------------------------------------- decide and act
    function route(conv, msg, a, forced, piiTypes) {
      const cust = customerOf(conv);
      const d = forced || decide(a);
      if (msg) msg.trace = buildTrace(a, d, conv.pending ? 'pending' : 'bot', piiTypes || [], cust);
      const loc = replyLocale(conv, a.lang);
      const cl = chatLocale(loc);
      const prefix = d.empathy && !d.frustrated ? chat(cl, 'empathy') + ' ' : '';
      if (d.intentId) conv.intentId = d.intentId;

      switch (d.route) {
        case 'unsupported': return unsupported(conv, a);
        case 'handoff': return handoff(conv, { reasonCode: d.reasonCode, rule: d.rule, intentId: d.intentId, priority: d.priority, analysis: a, empathy: d.empathy || d.frustrated }, cl);
        case 'smalltalk':
        case 'answer': return answer(conv, d.intentId, loc, prefix);
        case 'task': return startTask(conv, d.intentId, a, loc, prefix);
        case 'lookup': return lookup(conv, d.intentId, a, loc, prefix);
        case 'clarify': return clarify(conv, msg, d.options, a, cl);
        default: return handoff(conv, { reasonCode: 'low_confidence', rule: 'R7', intentId: null, priority: 'normal', analysis: a }, cl);
      }
    }

    function forcedDecision(intentId, a) {
      const intent = intentById(intentId);
      const risk = S().riskIntents || {};
      const base = { score: null, band: 'chosen', margin: null, frustrated: false, empathy: false, candidates: [], intentId };
      if (!intent) return Object.assign(base, { route: 'handoff', rule: 'R7', priority: 'normal', reasonCode: 'low_confidence' });
      if (risk[intentId]) return Object.assign(base, { route: 'handoff', rule: intentId === 'human' ? 'R1' : 'R2', priority: risk[intentId], reasonCode: intentId === 'human' ? 'asked_for_person' : 'high_risk' });
      const kind = intent.kind;
      const routeName = kind === 'task' ? 'task' : kind === 'lookup' ? 'lookup' : kind === 'smalltalk' ? 'smalltalk' : kind === 'handoff' ? 'handoff' : 'answer';
      return Object.assign(base, { route: routeName, rule: 'R6', priority: 'normal', reasonCode: routeName === 'handoff' ? 'needs_person' : null });
    }

    function answer(conv, intentId, loc, prefix, opts3) {
      const o = opts3 || {};
      const intent = intentById(intentId);
      const art = articleForIntent(intent);
      const fb = S().fallbackLocale;
      if (!loc) return unsupported(conv, { lang: conv.lang });
      const variant = art && art.variants[loc];
      if (variant && variant.status === 'approved') {
        const m = bot(conv, loc, 'answer', (prefix || '') + renderBody(variant.body, loc), {
          source: { articleId: art.id, title: art.title, locale: loc, approvedAt: variant.updatedAt, approvedBy: variant.approvedBy, learned: art.provenance && art.provenance.source === 'learned' },
          note: o.note || null,
        });
        conv.outcomes.push({ type: 'answer', intentId, at: m.at });
        return m;
      }
      const fbVariant = art && art.variants[fb];
      if (!fbVariant || fbVariant.status !== 'approved') {
        return handoff(conv, { reasonCode: 'no_approved_answer', rule: 'R5', intentId, priority: 'normal', analysis: null }, chatLocale(loc));
      }
      if (conv.fallbackAccepted === fb) {
        return answer(conv, intentId, fb, prefix, { note: { key: 'fallback_note', lang: loc, fallback: fb } });
      }
      const cl = chatLocale(loc);
      return bot(conv, cl, 'fallback', chat(cl, 'fallback_offer', { lang: langName(loc, cl), fallback: langName(fb, cl) }), {
        intentId,
        missingLocale: loc,
        options: [
          { type: 'fallback', locale: fb, label: chat(cl, 'btn_use_fallback', { fallback: langName(fb, cl) }) },
          { type: 'agent', label: chat(cl, 'btn_agent') },
        ],
      });
    }

    function unsupported(conv, a) {
      const fb = S().fallbackLocale;
      if (S().unsupportedBehavior === 'agent') {
        return handoff(conv, { reasonCode: 'unsupported_language', rule: 'R4', intentId: null, priority: 'normal', analysis: a }, fb);
      }
      conv.outcomes.push({ type: 'unsupported_language', lang: a.lang, at: now() });
      return bot(conv, fb, 'fallback', chat(fb, 'unsupported', { lang: langName(a.lang, fb), fallback: langName(fb, fb) }), {
        unsupportedLang: a.lang,
        options: [
          { type: 'continue_lang', locale: fb, label: chat(fb, 'btn_continue_in', { fallback: langName(fb, fb) }) },
          { type: 'agent', label: chat(fb, 'btn_agent') },
        ],
      });
    }

    function clarify(conv, msg, optionIds, a, cl) {
      const im = intentMap();
      const m = bot(conv, cl, 'clarify', chat(cl, 'clarify_prompt'), {
        options: optionIds.map((id) => ({ type: 'clarify', intentId: id, label: (im[id] && (im[id].label[cl] || im[id].label.en)) || id }))
          .concat([{ type: 'clarify_other', label: chat(cl, 'clarify_other') }]),
      });
      conv.clarify = { msgId: m.id, analysis: { lang: a.lang, entities: a.entities, sentiment: a.sentiment, det: a.det, remembered: a.remembered, usable: a.usable, tokens: a.tokens, normalized: a.normalized, ranked: a.ranked, coverage: a.coverage, unknownWords: a.unknownWords, riskKeyword: null } };
      return m;
    }

    function lookup(conv, intentId, a, loc, prefix) {
      const intent = intentById(intentId);
      const cust = customerOf(conv);
      const cl = chatLocale(loc);
      let text;
      if (intent.lookup === 'transfer') {
        const tx = cust && [...cust.transfers].sort((x, y) => y.at - x.at)[0];
        if (!tx) text = chat(cl, 'track_transfer_none');
        else {
          const contact = cust.contacts.find((c) => c.id === tx.contactId) || { name: '—' };
          const status = adapters.payments.statusOf(tx);
          text = chat(cl, 'track_transfer', { ref: tx.id, amount: money(tx.amount, S().pricing.walletCurrency, cl), name: contact.name, status: chat(cl, 'tx_' + status) });
        }
      } else {
        const wanted = a.entities.orderId;
        const order = cust && (wanted ? cust.orders.find((o) => o.id === wanted) : [...cust.orders].filter((o) => o.status !== 'cancelled').sort((x, y) => y.placedAt - x.placedAt)[0]);
        if (!order) text = chat(cl, wanted ? 'unknown_order' : 'no_orders');
        else {
          text = chat(cl, 'track_order', { order: order.id, item: order.item, status: chat(cl, 'st_' + order.status) });
          if (order.status === 'shipped' && order.eta) text += ' ' + chat(cl, 'track_order_eta', { date: U.dateTime(order.eta, intlLocale(cl), { dateStyle: 'medium' }) });
        }
      }
      const m = bot(conv, cl, 'lookup', (prefix || '') + text, { lookup: intent.lookup });
      conv.outcomes.push({ type: 'lookup', intentId, at: m.at });
      return m;
    }

    // ---------------------------------------------------------------- tasks
    function startTask(conv, intentId, a, loc, prefix) {
      const intent = intentById(intentId);
      const cl = chatLocale(loc);
      const task = intent.task;
      const adapter = task === 'send_money' ? adapters.payments : adapters.orders;
      if (!adapter.available()) {
        bot(conv, cl, 'notice', chat(cl, 'action_unavailable'));
        return handoff(conv, { reasonCode: 'integration_unavailable', rule: 'R5', intentId, priority: 'normal', analysis: a }, cl);
      }
      const slots = {};
      if (task === 'send_money') {
        if (a.entities.recipient) slots.recipientId = a.entities.recipient.id;
        if (a.entities.amount) slots.amount = { value: a.entities.amount.value, currency: a.entities.amount.currency };
      } else if (a.entities.orderId) slots.orderId = a.entities.orderId;
      conv.collect = { task, intentId, slots, attempts: 0, locale: cl, asking: null };
      return continueTask(conv, prefix);
    }

    function continueTask(conv, prefix, introKey) {
      const c = conv.collect;
      const cl = c.locale;
      const cust = customerOf(conv);
      const p = S().pricing;
      const say = (kind, text, data) => { const m = bot(conv, cl, kind, (prefix || '') + text, data); prefix = ''; return m; };

      if (c.task === 'send_money') {
        const contact = cust.contacts.find((x) => x.id === c.slots.recipientId);
        if (!contact) {
          c.asking = 'recipient';
          return say('ask', chat(cl, 'ask_recipient'), { options: cust.contacts.map((x) => ({ type: 'recipient', contactId: x.id, label: x.name + ' · ' + (x.relation[cl] || x.relation.en) })) });
        }
        const amt = c.slots.amount;
        let problem = null;
        if (!amt) problem = 'ask_amount';
        else if (amt.currency && amt.currency !== p.walletCurrency) problem = 'amount_currency';
        else if (!(amt.value > 0)) problem = 'amount_invalid';
        else if (amt.value > p.maxPerTransfer) problem = 'amount_over_limit';
        else if (amt.value + p.fee > cust.wallet.balance) problem = 'amount_over_balance';
        if (problem) {
          c.asking = 'amount';
          if (problem !== 'ask_amount') { c.attempts++; c.slots.amount = null; }
          if (c.attempts >= 3) return giveUp(conv, cl);
          const vars = { name: contact.name, currency: p.walletCurrency, max: money(p.maxPerTransfer, p.walletCurrency, cl), balance: money(cust.wallet.balance, p.walletCurrency, cl) };
          const text = problem === 'ask_amount' ? chat(cl, 'ask_amount', vars) : chat(cl, problem, vars) + (problem === 'amount_currency' ? '' : ' ' + chat(cl, 'ask_amount', vars));
          return say('ask', text, { field: 'amount' });
        }
        return review(conv, 'send_money', { recipientId: contact.id, amount: { value: amt.value, currency: p.walletCurrency } }, cl, introKey, prefix);
      }

      // cancel_order
      const cancellable = cust.orders.filter((o) => o.status === 'processing');
      if (c.slots.orderId) {
        const order = cust.orders.find((o) => o.id === c.slots.orderId);
        if (!order) {
          c.slots.orderId = null; c.attempts++;
          if (c.attempts >= 3) return giveUp(conv, cl);
          return say('ask', chat(cl, 'unknown_order') + ' ' + chat(cl, 'ask_order'), { options: cancellable.map((o) => ({ type: 'order', orderId: o.id, label: o.id + ' · ' + o.item })) });
        }
        if (order.status !== 'processing') {
          conv.collect = null;
          return say('notice', chat(cl, 'order_not_cancellable', { order: order.id, status: chat(cl, 'st_' + order.status) }), { options: [{ type: 'agent', label: chat(cl, 'btn_agent') }] });
        }
        return review(conv, 'cancel_order', { orderId: order.id }, cl, introKey, prefix);
      }
      if (!cancellable.length) { conv.collect = null; return say('notice', chat(cl, 'no_orders')); }
      c.asking = 'order';
      return say('ask', chat(cl, 'ask_order'), { options: cancellable.map((o) => ({ type: 'order', orderId: o.id, label: o.id + ' · ' + o.item })) });
    }

    function giveUp(conv, cl) {
      conv.collect = null;
      bot(conv, cl, 'notice', chat(cl, 'task_gave_up'));
      return handoff(conv, { reasonCode: 'task_incomplete', rule: 'R7', intentId: conv.intentId, priority: 'normal', analysis: null }, cl);
    }

    /** Builds the review card: everything the customer needs to see before saying yes. */
    function review(conv, task, slots, cl, introKey, prefix) {
      const cust = customerOf(conv);
      const p = S().pricing;
      const ttl = (S().policy.confirmTtlMin || BD.policy.DEFAULT_POLICY.confirmTtlMin) * 60000;
      if (introKey) bot(conv, cl, 'notice', chat(cl, introKey));
      const cardId = nextId('card', 'RC');
      const expiresAt = now() + ttl;
      let title, rows, consequence, actions;
      if (task === 'send_money') {
        const contact = cust.contacts.find((x) => x.id === slots.recipientId);
        const q = adapters.payments.quote(cust, contact, slots.amount.value);
        title = chat(cl, 'review_send');
        rows = [
          [chat(cl, 'f_to'), contact.name + ' · ' + (contact.relation[cl] || contact.relation.en) + ' · ' + contact.country],
          [chat(cl, 'f_send'), money(slots.amount.value, p.walletCurrency, cl)],
          [chat(cl, 'f_fee'), money(q.fee, p.walletCurrency, cl)],
          [chat(cl, 'f_total'), money(q.total, p.walletCurrency, cl), 'strong'],
          [chat(cl, 'f_rate'), '1 ' + p.walletCurrency + ' = ' + U.number(q.rate, intlLocale(cl), 4) + ' ' + q.currency],
          [chat(cl, 'f_receives'), money(q.payout, q.currency, cl), 'strong'],
          [chat(cl, 'f_eta'), chat(cl, 'f_eta_val', { min: q.etaMinutes })],
        ];
        consequence = chat(cl, 'consequence_send');
        actions = [
          { type: 'confirm', label: chat(cl, 'btn_confirm_send'), primary: true },
          { type: 'edit', field: 'amount', label: chat(cl, 'btn_edit_amount') },
          { type: 'edit', field: 'recipient', label: chat(cl, 'btn_edit_recipient') },
          { type: 'dont', label: chat(cl, 'btn_dont') },
        ];
      } else if (task === 'cancel_order') {
        const order = cust.orders.find((o) => o.id === slots.orderId);
        title = chat(cl, 'review_cancel');
        rows = [
          [chat(cl, 'f_order'), order.id],
          [chat(cl, 'f_item'), order.item],
          [chat(cl, 'f_refund'), money(order.total, p.walletCurrency, cl), 'strong'],
          [chat(cl, 'f_refund_to'), chat(cl, 'f_refund_val')],
        ];
        consequence = chat(cl, 'consequence_cancel');
        actions = [{ type: 'confirm', label: chat(cl, 'btn_confirm_cancel'), primary: true }, { type: 'dont', label: chat(cl, 'btn_dont') }];
      } else {
        title = chat(cl, 'review_freeze');
        rows = [[chat(cl, 'f_card'), '•••• ' + cust.cardLast4]];
        consequence = chat(cl, 'consequence_freeze');
        actions = [{ type: 'confirm', label: chat(cl, 'btn_confirm_freeze'), primary: true }, { type: 'dont', label: chat(cl, 'btn_dont') }];
      }
      const m = bot(conv, cl, 'review', (prefix || '') + title, {
        cardId, task, title, rows, consequence, actions, expiresAt,
        expiresText: chat(cl, 'expires', { time: U.dateTime(expiresAt, intlLocale(cl), { hour: '2-digit', minute: '2-digit' }) }),
        hint: chat(cl, 'type_confirm'),
      });
      conv.pending = { cardId, task, slots: U.clone(slots), expiresAt, msgId: m.id, locale: cl, intentId: conv.collect ? conv.collect.intentId : conv.intentId };
      conv.collect = null;
      audit('assistant', 'review.shown', conv.id + ' ' + task + ' ' + cardId);
      return m;
    }

    function interpretReply(text) {
      if (/[?¿؟]/.test(text)) return 'other';
      const f = BD.nlp.fold(text).replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
      if (AFFIRM.has(f)) return 'affirm';
      if (NEGATE.has(f)) return 'negate';
      return 'other';
    }

    function strongOther(a, ownIntent) {
      if (a.riskKeyword) return true;
      const p = Object.assign({}, BD.policy.DEFAULT_POLICY, S().policy);
      const top = a.ranked[0];
      const second = a.ranked[1] || { score: 0 };
      if (!top || top.intent === ownIntent) return false;
      if ((S().riskIntents || {})[top.intent] && top.score >= p.riskMin) return true;
      return top.score >= p.answerMin && top.score - second.score >= p.minMargin;
    }

    /** Returns true if the message was fully handled as a reply to the pending review card. */
    function handlePendingReply(conv, msg, text, a, lastBot, humanMode) {
      const pnd = conv.pending;
      const cl = pnd.locale;
      const kind = interpretReply(text);
      msg.trace = msg.trace || buildTrace(a, null, 'pending', [], customerOf(conv));

      if (now() > pnd.expiresAt) {
        conv.pending = null;
        audit('assistant', 'review.expired', conv.id + ' ' + pnd.cardId);
        if (kind === 'negate') { bot(conv, cl, 'notice', chat(cl, 'cancelled_nothing')); return true; }
        if (kind === 'affirm' || !strongOther(a, pnd.intentId)) { review(conv, pnd.task, pnd.slots, cl, 'expired_review'); return true; }
        bot(conv, cl, 'notice', chat(cl, 'pending_dropped'));
        return humanMode;
      }
      if (kind === 'affirm') {
        if (!lastBot || lastBot.id !== pnd.msgId) {
          conv.pending = null;
          audit('assistant', 'review.stale', conv.id + ' ' + pnd.cardId);
          review(conv, pnd.task, pnd.slots, cl, 'stale_card');
          return true;
        }
        execute(conv, 'typed');
        return true;
      }
      if (kind === 'negate') { cancelPending(conv, cl); return true; }

      if (!humanMode && pnd.task === 'send_money' && (a.entities.amount || a.entities.recipient) && !strongOther(a, 'send_money')) {
        conv.pending = null;
        audit('assistant', 'review.voided_by_change', conv.id + ' ' + pnd.cardId);
        const slots = U.clone(pnd.slots);
        if (a.entities.recipient) slots.recipientId = a.entities.recipient.id;
        if (a.entities.amount) slots.amount = { value: a.entities.amount.value, currency: a.entities.amount.currency };
        conv.collect = { task: 'send_money', intentId: pnd.intentId, slots, attempts: 0, locale: cl, asking: null };
        continueTask(conv, '', 'updated_review');
        return true;
      }
      if (!humanMode && pnd.task === 'cancel_order' && a.entities.orderId && !strongOther(a, 'cancel_order')) {
        conv.pending = null;
        audit('assistant', 'review.voided_by_change', conv.id + ' ' + pnd.cardId);
        conv.collect = { task: 'cancel_order', intentId: pnd.intentId, slots: { orderId: a.entities.orderId }, attempts: 0, locale: cl, asking: null };
        continueTask(conv, '', 'updated_review');
        return true;
      }
      const words = U.clean(text).split(' ').filter(Boolean).length;
      if (!strongOther(a, pnd.intentId) && words <= 3) {
        conv.pending = null;
        audit('assistant', 'review.voided_ambiguous', conv.id + ' ' + pnd.cardId);
        review(conv, pnd.task, pnd.slots, cl, 'ambiguous_review');
        return true;
      }
      conv.pending = null;
      audit('assistant', 'review.voided_new_topic', conv.id + ' ' + pnd.cardId);
      bot(conv, cl, 'notice', chat(cl, 'pending_dropped'));
      return humanMode;
    }

    function handleCollect(conv, msg, text, a, piiTypes) {
      const c = conv.collect;
      const cl = c.locale;
      if (interpretReply(text) === 'negate') {
        conv.collect = null;
        bot(conv, cl, 'notice', chat(cl, 'task_set_aside'));
        msg.trace = buildTrace(a, null, 'collect', piiTypes, customerOf(conv));
        return true;
      }
      let filled = false;
      if (c.task === 'send_money') {
        if (a.entities.recipient) { c.slots.recipientId = a.entities.recipient.id; filled = true; }
        if (a.entities.amount) { c.slots.amount = { value: a.entities.amount.value, currency: a.entities.amount.currency }; filled = true; }
      } else if (a.entities.orderId) { c.slots.orderId = a.entities.orderId; filled = true; }

      if (!filled && strongOther(a, c.intentId)) {
        conv.collect = null;
        bot(conv, cl, 'notice', chat(cl, 'task_set_aside'));
        return false; // route the new request normally
      }
      msg.trace = buildTrace(a, null, 'collect', piiTypes, customerOf(conv));
      if (!filled) {
        c.attempts++;
        if (c.attempts >= 2) { giveUp(conv, cl); return true; }
      }
      continueTask(conv, '');
      return true;
    }

    function cancelPending(conv, cl) {
      const pnd = conv.pending;
      conv.pending = null;
      conv.collect = null;
      audit('customer', 'review.cancelled', conv.id + (pnd ? ' ' + pnd.task + ' ' + pnd.cardId : ''));
      return bot(conv, cl, 'notice', chat(cl, 'cancelled_nothing'));
    }

    function execute(conv, method) {
      const pnd = conv.pending;
      conv.pending = null;
      const cust = customerOf(conv);
      const cl = pnd.locale;
      const confirmation = { cardId: pnd.cardId, method, at: now() };
      let result;
      let text;
      if (pnd.task === 'send_money') {
        const contact = cust.contacts.find((x) => x.id === pnd.slots.recipientId);
        result = adapters.payments.send(cust, contact, pnd.slots.amount.value);
        if (result.ok) text = chat(cl, 'done_send', { amount: money(pnd.slots.amount.value, S().pricing.walletCurrency, cl), name: contact.name, ref: result.transfer.id });
      } else if (pnd.task === 'cancel_order') {
        result = adapters.orders.cancel(cust, pnd.slots.orderId);
        if (result.ok) text = chat(cl, 'done_cancel', { order: result.order.id, refund: money(result.order.total, S().pricing.walletCurrency, cl) });
      } else {
        result = adapters.cards.freeze(cust);
        if (result.ok) text = chat(cl, 'done_freeze', { last4: cust.cardLast4 });
      }
      if (!result.ok) {
        audit('assistant', pnd.task + '.failed', conv.id + ' ' + pnd.cardId + ' (' + result.error + ')');
        return bot(conv, cl, 'error', chat(cl, result.error === 'unavailable' ? 'action_unavailable' : 'action_failed'));
      }
      const ref = result.transfer ? result.transfer.id : result.order ? result.order.id : 'card ' + cust.cardLast4;
      conv.actions = conv.actions || [];
      conv.actions.push({ task: pnd.task, ref, confirmation });
      conv.outcomes.push({ type: 'task', intentId: pnd.intentId, task: pnd.task, at: now() });
      audit('customer:' + cust.id, pnd.task + '.executed', conv.id + ' ' + ref + ' confirmed by ' + method + ' on ' + pnd.cardId);
      return bot(conv, cl, 'receipt', text, { task: pnd.task, ref, confirmation });
    }

    // ---------------------------------------------------------------- customer choices (buttons)
    function choose(convId, payload) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      const before = conv.messages.length;
      const lastBot = lastBotMessage(conv);
      const cust = customerOf(conv);
      const cl = chatLocale(replyLocale(conv, conv.lang || (cust && cust.prefLang) || S().fallbackLocale));
      const echo = (label) => addMessage(conv, { from: 'customer', kind: 'choice', text: label, lang: cl });
      const p = payload || {};

      switch (p.type) {
        case 'clarify': {
          if (!conv.clarify || conv.clarify.msgId !== p.msgId) return stale(conv, before, cl);
          const saved = conv.clarify; conv.clarify = null;
          const m = echo(p.label || p.intentId);
          const d = forcedDecision(p.intentId, saved.analysis);
          m.trace = buildTrace(saved.analysis, d, 'bot', [], cust);
          route(conv, null, saved.analysis, d);
          break;
        }
        case 'clarify_other': {
          if (!conv.clarify || conv.clarify.msgId !== p.msgId) return stale(conv, before, cl);
          const saved = conv.clarify; conv.clarify = null;
          echo(p.label || chat(cl, 'clarify_other'));
          handoff(conv, { reasonCode: 'customer_chose_other', rule: 'R6', intentId: null, priority: 'normal', analysis: saved.analysis }, cl);
          break;
        }
        case 'fallback': {
          echo(p.label || p.locale);
          conv.fallbackAccepted = p.locale;
          const msg = conv.messages.find((m) => m.id === p.msgId);
          const missing = (msg && msg.data && msg.data.missingLocale) || conv.lang;
          answer(conv, p.intentId || (msg && msg.data && msg.data.intentId), p.locale, '', { note: { key: 'fallback_note', lang: missing, fallback: p.locale } });
          break;
        }
        case 'continue_lang': {
          echo(p.label || p.locale);
          conv.prefLang = p.locale;
          bot(conv, p.locale, 'notice', chat(p.locale, 'continue_language', { lang: langName(p.locale, p.locale) }));
          break;
        }
        case 'agent':
        case 'human': {
          if (conv.mode === 'human') return { ok: true, conv, added: [] };
          echo(p.label || chat(cl, 'talk_to_person'));
          conv.pending = null; conv.collect = null; conv.clarify = null;
          handoff(conv, { reasonCode: 'asked_for_person', rule: 'R1', intentId: conv.intentId, priority: (S().riskIntents || {}).human || 'normal', analysis: null }, cl);
          break;
        }
        case 'recipient': {
          if (!conv.collect || conv.collect.task !== 'send_money') return stale(conv, before, cl);
          echo(p.label || p.contactId);
          conv.collect.slots.recipientId = p.contactId;
          continueTask(conv, '');
          break;
        }
        case 'order': {
          if (!conv.collect || conv.collect.task !== 'cancel_order') return stale(conv, before, cl);
          echo(p.label || p.orderId);
          conv.collect.slots.orderId = p.orderId;
          continueTask(conv, '');
          break;
        }
        case 'confirm': {
          const pnd = conv.pending;
          if (!pnd || pnd.cardId !== p.cardId || !lastBot || lastBot.id !== pnd.msgId) return stale(conv, before, cl, true);
          echo(p.label || 'Confirm');
          if (now() > pnd.expiresAt) {
            conv.pending = null;
            audit('assistant', 'review.expired', conv.id + ' ' + pnd.cardId);
            review(conv, pnd.task, pnd.slots, pnd.locale, 'expired_review');
            break;
          }
          execute(conv, 'button');
          break;
        }
        case 'dont': {
          if (!conv.pending || conv.pending.cardId !== p.cardId) return stale(conv, before, cl, true);
          echo(p.label || 'Cancel');
          cancelPending(conv, conv.pending.locale);
          break;
        }
        case 'edit': {
          const pnd = conv.pending;
          if (!pnd || pnd.cardId !== p.cardId) return stale(conv, before, cl, true);
          echo(p.label || 'Edit');
          conv.pending = null;
          audit('customer', 'review.edit', conv.id + ' ' + pnd.cardId + ' ' + p.field);
          const slots = U.clone(pnd.slots);
          if (p.field === 'amount') slots.amount = null;
          if (p.field === 'recipient') slots.recipientId = null;
          conv.collect = { task: pnd.task, intentId: pnd.intentId, slots, attempts: 0, locale: pnd.locale, asking: null };
          continueTask(conv, '');
          break;
        }
        case 'protect': {
          // A freeze offer is only valid in a fraud or lost-card hand-off, and only the latest offer counts.
          if (!BD.policy.protectAllowed(conv.handoff) || !lastBot || lastBot.id !== p.msgId || lastBot.kind !== 'protect') {
            audit('customer', 'protect.refused', conv.id);
            return stale(conv, before, cl);
          }
          echo(p.label || 'Freeze card');
          if (!adapters.cards.available() || (cust && cust.cardFrozen)) { bot(conv, cl, 'notice', chat(cl, 'protect_unavailable')); break; }
          review(conv, 'freeze_card', {}, cl);
          break;
        }
        default:
          return { ok: false, error: 'unknown_choice' };
      }
      emit('change', { convId: conv.id });
      return { ok: true, conv, added: conv.messages.slice(before) };
    }

    function stale(conv, before, cl, isConfirm) {
      if (isConfirm) audit('assistant', 'review.stale_click', conv.id);
      bot(conv, cl, 'notice', chat(cl, 'stale_card'));
      emit('change', { convId: conv.id });
      return { ok: false, error: 'stale', added: conv.messages.slice(before) };
    }

    // ---------------------------------------------------------------- hand off
    function queuePosition(conv) {
      const order = BD.policy.PRIORITIES;
      const waiting = state.conversations
        .filter((c) => (c.status === 'open' || c.status === 'queued') && !c.assignee)
        .sort((a, b) => order.indexOf(b.priority) - order.indexOf(a.priority) || (a.handoff ? a.handoff.at : a.createdAt) - (b.handoff ? b.handoff.at : b.createdAt));
      const i = waiting.findIndex((c) => c.id === conv.id);
      return i < 0 ? null : i + 1;
    }

    function waitStatus(conv) {
      if (!conv || conv.mode !== 'human' || conv.status === 'resolved') return null;
      const cust = customerOf(conv);
      const cl = chatLocale(replyLocale(conv, conv.lang || (cust && cust.prefLang) || 'en'));
      if (conv.assignee) {
        const u = userById(conv.assignee);
        return { kind: 'assigned', text: chat(cl, 'wait_assigned', { agent: u ? u.name : '' }) };
      }
      if (conv.status === 'queued' || !isOpen()) {
        const t = (conv.handoff && conv.handoff.queuedUntil) || nextOpen();
        return { kind: 'queued', text: chat(cl, 'wait_queued', { time: t ? formatWhen(t, cl) : '—' }) };
      }
      const pos = queuePosition(conv) || 1;
      return { kind: 'open', position: pos, text: chat(cl, 'wait_open', { pos, min: pos * 4 }) };
    }

    function handoff(conv, h, cl) {
      const cust = customerOf(conv);
      const open = isOpen();
      const a = h.analysis;
      const im = intentMap();
      // A low-confidence hand-off has no known topic: keep the model's guess only as a labelled guess,
      // so neither the agent summary nor any protective offer treats it as the real topic.
      const unsure = h.reasonCode === 'low_confidence' || h.reasonCode === 'out_of_scope';
      const guessId = unsure ? h.intentId || null : null;
      if (unsure) h = Object.assign({}, h, { intentId: null });
      conv.mode = 'human';
      conv.status = open ? 'open' : 'queued';
      conv.priority = BD.policy.maxPriority(conv.priority || 'low', h.priority || 'normal');
      conv.pending = null; conv.collect = null; conv.clarify = null;
      if (h.intentId) conv.intentId = h.intentId;
      conv.unread = (conv.unread || 0) + 1;
      const lastCustomer = [...conv.messages].reverse().find((m) => m.from === 'customer' && m.kind !== 'choice');
      const earlier = conv.outcomes.filter((o) => o.intentId).map((o) => ({ type: o.type, intentId: o.intentId }));
      const queuedUntil = open ? null : nextOpen();
      conv.handoff = {
        at: now(), reasonCode: h.reasonCode, rule: h.rule, intentId: h.intentId || null,
        intentLabel: h.intentId && im[h.intentId] ? im[h.intentId].label.en : null,
        guessIntentId: guessId,
        lang: conv.lang, priority: conv.priority, queuedUntil,
        parts: {
          customer: cust ? cust.name : conv.customerName,
          lang: conv.lang,
          quote: lastCustomer ? lastCustomer.text.slice(0, 180) : '',
          intentId: h.intentId || null,
          reasonCode: h.reasonCode,
          mood: a ? a.sentiment.score : 0,
          earlier: earlier.slice(-3),
          actions: (conv.actions || []).map((x) => ({ task: x.task, ref: x.ref })),
        },
        entities: a ? safeEntities(a.entities, cust) : {},
        sentiment: { score: a ? a.sentiment.score : 0, reasons: a ? a.sentiment.reasons : [] },
      };
      if ((h.reasonCode === 'low_confidence' || h.reasonCode === 'out_of_scope') && lastCustomer) {
        state.unresolved.push({ at: now(), convId: conv.id, text: lastCustomer.text, lang: conv.lang });
      }
      const parts = [];
      if (h.empathy) parts.push(chat(cl, 'empathy'));
      // Out of scope: say plainly that this is not something Lumora handles, rather than "not sure".
      if (h.reasonCode === 'out_of_scope') parts.push(chat(cl, 'handoff_oos'));
      else if (h.reasonCode === 'low_confidence') parts.push(chat(cl, 'handoff_low'));
      parts.push(open ? chat(cl, 'handoff_open') : chat(cl, 'handoff_queued', { time: queuedUntil ? formatWhen(queuedUntil, cl) : '—' }));
      if (conv.priority === 'urgent') parts.push(chat(cl, 'handoff_urgent'));
      // A workflow's hand-off is quiet: any message to the customer comes from an approved acknowledgement step.
      const m = h.quiet ? null : bot(conv, cl, 'handoff', parts.join(' '), { status: conv.status, queuedUntil, priority: conv.priority });
      audit('assistant', 'conversation.handoff', conv.id + ' · ' + h.reasonCode + ' · ' + conv.priority + ' · ' + (h.rule || ''));

      // Offer to freeze the card only when the hand-off is for a card-risk topic (rule R2), never on a guess.
      if (!h.quiet && BD.policy.protectAllowed(conv.handoff)) {
        if (adapters.cards.available() && cust && !cust.cardFrozen) {
          bot(conv, cl, 'protect', chat(cl, 'protect_offer', { last4: cust.cardLast4 }), { options: [{ type: 'protect', label: chat(cl, 'btn_confirm_freeze') }] });
        } else {
          bot(conv, cl, 'notice', chat(cl, 'protect_unavailable'));
        }
      }
      return m;
    }

    /** Agent-facing summary sentence(s), localised through the workspace UI strings. */
    function composeSummary(conv, t) {
      const h = conv.handoff;
      if (!h) return '';
      if (!h.parts) return h.summary || '';
      const tr = t || ((k, v) => BD.i18n.t('en', k, v));
      const im = intentMap();
      const P = h.parts;
      const lines = [];
      lines.push(tr('sum.wrote', { customer: P.customer, lang: langName(P.lang || 'en', 'en') }));
      if (P.quote) lines.push(tr('sum.said', { quote: P.quote }));
      if (P.intentId && im[P.intentId]) lines.push(tr('sum.topic', { topic: im[P.intentId].label.en }));
      const ents = Object.entries(h.entities || {}).map(([k, v]) => tr('ent.' + k) + ': ' + v);
      if (ents.length) lines.push(tr('sum.details', { details: ents.join(', ') }));
      if (P.earlier && P.earlier.length) lines.push(tr('sum.earlier', { list: P.earlier.map((e) => (im[e.intentId] ? im[e.intentId].label.en : e.intentId) + ' (' + tr('out.' + e.type) + ')').join(', ') }));
      if (P.actions && P.actions.length) lines.push(tr('sum.actions', { list: P.actions.map((x) => tr('task.' + x.task) + ' ' + x.ref).join(', ') }));
      lines.push(tr('sum.reason', { reason: tr('reason.' + P.reasonCode) }));
      if (P.mood >= (S().policy.frustrationEmpathy || 0.35)) lines.push(tr('sum.mood', { score: P.mood.toFixed(2) }));
      return lines.join(' ');
    }

    // ---------------------------------------------------------------- agent actions
    function assign(convId, userId, actorId) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!can(actorId, 'assign')) return { ok: false, error: 'forbidden' };
      if (userId && !userById(userId)) return { ok: false, error: 'not_found' };
      conv.assignee = userId || null;
      if (conv.status !== 'resolved') conv.status = userId ? 'assigned' : isOpen() ? 'open' : 'queued';
      audit(actorId, 'conversation.assigned', convId + ' → ' + (userId || 'unassigned'));
      emit('change', { convId });
      return { ok: true };
    }

    function setStatus(convId, status, actorId) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!can(actorId, 'resolve')) return { ok: false, error: 'forbidden' };
      if (!['open', 'pending', 'assigned', 'resolved'].includes(status)) return { ok: false, error: 'invalid' };
      conv.status = status;
      if (status === 'resolved') { conv.resolvedAt = now(); conv.resolvedBy = conv.mode === 'human' ? 'agent' : 'bot'; conv.pending = null; conv.collect = null; }
      audit(actorId, 'conversation.status', convId + ' → ' + status);
      emit('change', { convId });
      return { ok: true };
    }

    function setPriority(convId, priority, actorId) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!can(actorId, 'assign')) return { ok: false, error: 'forbidden' };
      if (!BD.policy.PRIORITIES.includes(priority)) return { ok: false, error: 'invalid' };
      conv.priority = priority;
      audit(actorId, 'conversation.priority', convId + ' → ' + priority);
      emit('change', { convId });
      return { ok: true };
    }

    function markRead(convId) {
      const conv = conversation(convId);
      if (conv && conv.unread) { conv.unread = 0; emit('change', { convId }); }
    }

    function agentReply(convId, actorId, rawText) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!can(actorId, 'reply')) return { ok: false, error: 'forbidden' };
      const text = U.clean(rawText);
      if (!text) return { ok: false, error: 'err.emptyReply' };
      if (text.length > MAX_LEN) return { ok: false, error: 'err.tooLong' };
      const scan = BD.pii.scan(text, S().privacy.patterns);
      if (scan.hasSecret) return { ok: false, error: 'err.secretInReply' };
      const u = userById(actorId);
      const cust = customerOf(conv);
      const cl = chatLocale(replyLocale(conv, conv.lang || (cust && cust.prefLang) || 'en'));
      const firstReply = !conv.messages.some((m) => m.from === 'agent');
      conv.mode = 'human';
      if (firstReply) addMessage(conv, { from: 'system', kind: 'joined', text: chat(cl, 'agent_joined', { agent: u.name }), lang: cl });
      addMessage(conv, { from: 'agent', author: u.name, authorId: u.id, text, lang: null });
      if (conv.firstAgentAt == null) conv.firstAgentAt = now();
      if (!conv.assignee) conv.assignee = actorId;
      if (conv.status !== 'resolved') conv.status = 'assigned';
      conv.unread = 0;
      audit(actorId, 'conversation.reply', convId);
      emit('change', { convId });
      return { ok: true };
    }

    /** Suggested replies: approved answers in the customer's reply language that match the thread. */
    function suggestReplies(convId) {
      const conv = conversation(convId);
      if (!conv) return [];
      const cust = customerOf(conv);
      const loc = replyLocale(conv, conv.lang || (cust && cust.prefLang) || 'en') || S().fallbackLocale;
      const lastCustomer = [...conv.messages].reverse().find((m) => m.from === 'customer' && m.kind !== 'choice');
      const scores = new Map();
      if (lastCustomer) {
        const cls = provider.classify(provider.normalize(BD.pii.scan(lastCustomer.text, S().privacy.patterns).nlpText).tokens);
        cls.ranked.slice(0, 4).forEach((r) => scores.set(r.intent, r.score));
      }
      if (conv.intentId && !scores.has(conv.intentId)) scores.set(conv.intentId, 1);
      const out = [];
      for (const [intentId, score] of [...scores.entries()].sort((x, y) => y[1] - x[1])) {
        const art = articleForIntent(intentById(intentId));
        if (!art) continue;
        const v = art.variants[loc] && art.variants[loc].status === 'approved' ? { loc, v: art.variants[loc] } : art.variants[S().fallbackLocale] && art.variants[S().fallbackLocale].status === 'approved' ? { loc: S().fallbackLocale, v: art.variants[S().fallbackLocale] } : null;
        if (!v) continue;
        out.push({ articleId: art.id, title: art.title, locale: v.loc, inCustomerLanguage: v.loc === loc, body: renderBody(v.v.body, v.loc), score: Math.round(score * 100) / 100 });
        if (out.length >= 3) break;
      }
      return out;
    }

    function resolve(convId, actorId, opts4) {
      const o = opts4 || {};
      const r = setStatus(convId, 'resolved', actorId);
      if (!r.ok) return r;
      if (o.propose) {
        const s = proposeKnowledge(convId, actorId, o.propose);
        if (!s.ok) return Object.assign({ resolved: true }, s);
        return { ok: true, suggestion: s.suggestion };
      }
      return { ok: true };
    }

    // ---------------------------------------------------------------- learn safely
    function proposeKnowledge(convId, actorId, p) {
      if (!can(actorId, 'propose')) return { ok: false, error: 'forbidden' };
      const question = U.clean(p.question);
      const answerText = U.clean(p.answer);
      if (!question || !answerText) return { ok: false, error: 'err.required' };
      if (question.length > 300 || answerText.length > MAX_LEN) return { ok: false, error: 'err.tooLong' };
      const reg = BD.languages.get(p.locale, S());
      if (!reg || !reg.caps.response) return { ok: false, error: 'err.localeNotAnswerable' };
      const q = BD.pii.scan(question, S().privacy.patterns);
      const an = BD.pii.scan(answerText, S().privacy.patterns);
      const removed = [...new Set(q.findings.concat(an.findings).map((f) => f.type))];
      const u = userById(actorId);
      const sug = {
        id: nextId('sug', 'S'), status: 'pending', convId, locale: p.locale, intentId: p.intentId || null,
        proposedBy: u.name, proposedAt: now(), question: q.masked, answer: an.masked, piiRemoved: removed,
        history: [{ at: now(), actor: u.name, action: 'proposed from a resolved conversation' + (removed.length ? ' (personal data removed: ' + removed.join(', ') + ')' : '') }],
      };
      state.kb.suggestions.unshift(sug);
      audit(actorId, 'knowledge.suggested', sug.id + ' from ' + convId);
      emit('change', { suggestionId: sug.id });
      return { ok: true, suggestion: sug };
    }

    function reviewSuggestion(sugId, actorId, decision) {
      const sug = state.kb.suggestions.find((s) => s.id === sugId);
      if (!sug) return { ok: false, error: 'not_found' };
      if (!can(actorId, 'review')) return { ok: false, error: 'forbidden' };
      if (sug.status !== 'pending') return { ok: false, error: 'err.alreadyReviewed' };
      const u = userById(actorId);
      const d = decision || {};
      if (d.decision === 'reject') {
        sug.status = 'rejected';
        sug.reviewedBy = u.name; sug.reviewedAt = now();
        sug.history.push({ at: now(), actor: u.name, action: 'rejected' + (d.reason ? ': ' + U.clean(d.reason).slice(0, 200) : '') });
        audit(actorId, 'knowledge.rejected', sug.id);
        emit('change', { suggestionId: sug.id });
        return { ok: true };
      }
      if (d.decision !== 'approve') return { ok: false, error: 'invalid' };
      const question = U.clean(d.question != null ? d.question : sug.question);
      const answerText = U.clean(d.answer != null ? d.answer : sug.answer);
      const title = U.clean(d.title || question).slice(0, 120);
      const locale = d.locale || sug.locale;
      if (!question || !answerText) return { ok: false, error: 'err.required' };
      const remaining = BD.pii.scan(question + '\n' + answerText, S().privacy.patterns).findings;
      if (remaining.length) return { ok: false, error: 'err.piiDetected', types: [...new Set(remaining.map((f) => f.type))] };

      const at = now();
      let intent = d.intentId ? intentById(d.intentId) : null;
      let art;
      if (intent) {
        intent.examples[locale] = intent.examples[locale] || [];
        if (!intent.examples[locale].includes(question)) intent.examples[locale].push(question);
        art = articleForIntent(intent);
        if (art && (!art.variants[locale] || art.variants[locale].status !== 'approved')) {
          art.variants[locale] = { body: answerText, status: 'approved', updatedAt: at, approvedBy: u.name };
          art.history.push({ at, actor: u.name, action: 'approved variant from suggestion ' + sug.id, locale });
        } else if (art) {
          art.history.push({ at, actor: u.name, action: 'added example phrasing from suggestion ' + sug.id, locale });
        }
      } else {
        const n = ++state.counters.learned;
        art = {
          id: 'KB-' + String(++state.counters.art), intentId: 'learned-' + n, title, tags: ['learned'],
          variants: { [locale]: { body: answerText, status: 'approved', updatedAt: at, approvedBy: u.name } },
          provenance: { source: 'learned', convId: sug.convId, proposedBy: sug.proposedBy, approvedBy: u.name, approvedAt: at, suggestionId: sug.id },
          history: [{ at: sug.proposedAt, actor: sug.proposedBy, action: 'proposed from conversation ' + sug.convId, locale }, { at, actor: u.name, action: 'approved', locale }],
        };
        intent = { id: art.intentId, kind: 'answer', status: 'approved', source: 'learned', articleId: art.id, label: { en: title, [locale]: title }, examples: { [locale]: [question] } };
        state.kb.intents.push(intent);
        state.kb.articles.push(art);
      }
      sug.status = 'approved';
      sug.reviewedBy = u.name; sug.reviewedAt = at;
      sug.question = question; sug.answer = answerText;
      sug.result = { intentId: intent.id, articleId: art ? art.id : null };
      sug.history.push({ at, actor: u.name, action: 'approved → ' + (art ? art.id : intent.id) });
      audit(actorId, 'knowledge.approved', sug.id + ' → ' + (art ? art.id : intent.id));
      retrain();
      emit('change', { suggestionId: sug.id });
      return { ok: true, intentId: intent.id, articleId: art ? art.id : null };
    }

    /** Create or edit an article variant. Agents may save drafts; reviewers approve. */
    function saveArticle(actorId, input) {
      const d = input || {};
      if (!can(actorId, 'draft')) return { ok: false, error: 'forbidden' };
      const wantsApproval = d.status === 'approved';
      if (wantsApproval && !can(actorId, 'review')) return { ok: false, error: 'err.reviewerOnly' };
      const title = U.clean(d.title);
      const body = U.clean(d.body);
      const locale = d.locale;
      const errors = [];
      if (!title) errors.push({ field: 'title', key: 'err.required' });
      if (!body) errors.push({ field: 'body', key: 'err.required' });
      if (body.length > MAX_LEN) errors.push({ field: 'body', key: 'err.tooLong' });
      const reg = BD.languages.get(locale, S());
      if (!reg || !reg.caps.response) errors.push({ field: 'locale', key: 'err.localeNotAnswerable' });
      const examples = (d.examples || []).map((x) => U.clean(x)).filter(Boolean);
      if (!d.id && !examples.length) errors.push({ field: 'examples', key: 'err.needExample' });
      const pii = BD.pii.scan(title + '\n' + body + '\n' + examples.join('\n'), S().privacy.patterns).findings;
      if (pii.length) errors.push({ field: 'body', key: 'err.piiDetected', types: [...new Set(pii.map((f) => f.type))] });
      if (errors.length) return { ok: false, errors };

      const u = userById(actorId);
      const at = now();
      let art = d.id ? state.kb.articles.find((x) => x.id === d.id) : null;
      if (d.id && !art) return { ok: false, error: 'not_found' };
      if (!art) {
        const n = ++state.counters.learned;
        art = { id: 'KB-' + String(++state.counters.art), intentId: 'custom-' + n, title, tags: [], variants: {}, provenance: { source: 'manual', createdBy: u.name, createdAt: at }, history: [] };
        state.kb.articles.push(art);
        state.kb.intents.push({ id: art.intentId, kind: 'answer', status: 'draft', source: 'manual', articleId: art.id, label: { en: title, [locale]: title }, examples: { [locale]: examples } });
        art.history.push({ at, actor: u.name, action: 'created', locale });
      }
      const prev = art.variants[locale];
      art.title = title;
      art.variants[locale] = { body, status: wantsApproval ? 'approved' : 'draft', updatedAt: at, approvedBy: wantsApproval ? u.name : null };
      art.history.push({ at, actor: u.name, action: (prev ? 'edited' : 'added variant') + ' · ' + (wantsApproval ? 'approved' : 'draft'), locale, previous: prev ? prev.body.slice(0, 160) : null });
      const intent = intentById(art.intentId);
      if (intent) {
        if (examples.length) { intent.examples[locale] = [...new Set((intent.examples[locale] || []).concat(examples))]; }
        if (Object.values(art.variants).some((v) => v.status === 'approved')) intent.status = 'approved';
        intent.label[locale] = intent.label[locale] || title;
      }
      audit(actorId, 'knowledge.saved', art.id + ' ' + locale + ' ' + (wantsApproval ? 'approved' : 'draft'));
      retrain();
      emit('change', { articleId: art.id });
      return { ok: true, article: art };
    }

    function setVariantStatus(actorId, articleId, locale, status) {
      if (!can(actorId, 'review')) return { ok: false, error: 'forbidden' };
      const art = state.kb.articles.find((x) => x.id === articleId);
      if (!art || !art.variants[locale]) return { ok: false, error: 'not_found' };
      if (!['approved', 'draft'].includes(status)) return { ok: false, error: 'invalid' };
      if (status === 'approved' && BD.pii.containsPii(art.variants[locale].body, S().privacy.patterns)) return { ok: false, error: 'err.piiDetected' };
      const u = userById(actorId);
      art.variants[locale].status = status;
      art.variants[locale].updatedAt = now();
      art.variants[locale].approvedBy = status === 'approved' ? u.name : null;
      art.history.push({ at: now(), actor: u.name, action: status === 'approved' ? 'approved' : 'returned to draft', locale });
      const intent = intentById(art.intentId);
      if (intent && intent.source !== 'seed') intent.status = Object.values(art.variants).some((v) => v.status === 'approved') ? 'approved' : 'draft';
      audit(actorId, 'knowledge.status', art.id + ' ' + locale + ' → ' + status);
      retrain();
      emit('change', { articleId });
      return { ok: true };
    }

    // ---------------------------------------------------------------- privacy access
    function revealPii(convId, msgId, actorId, reason) {
      const conv = conversation(convId);
      if (!conv) return { ok: false, error: 'not_found' };
      if (!S().privacy.revealRoles.includes((userById(actorId) || {}).role)) return { ok: false, error: 'forbidden' };
      const why = U.clean(reason);
      if (why.length < 5) return { ok: false, error: 'err.reasonRequired' };
      const msg = conv.messages.find((m) => m.id === msgId);
      if (!msg || !msg.pii) return { ok: false, error: 'not_found' };
      const values = msg.pii.filter((r) => r.vaultId && conv.vault[r.vaultId]).map((r) => ({ type: r.type, masked: r.masked, value: conv.vault[r.vaultId].value }));
      audit(actorId, 'privacy.revealed', convId + ' ' + msgId + ' types: ' + values.map((v) => v.type).join(', ') + ' · reason: ' + why.slice(0, 120));
      emit('change', { convId });
      return { ok: true, values };
    }

    function applyRetention() {
      const limit = now() - S().privacy.retentionDays * 86400000;
      let removed = 0;
      for (const c of state.conversations) {
        for (const [k, v] of Object.entries(c.vault || {})) if (v.at < limit) { delete c.vault[k]; removed++; }
      }
      if (removed) audit('system', 'privacy.retention', removed + ' stored personal values deleted');
      return removed;
    }

    // ---------------------------------------------------------------- settings
    function updateSettings(actorId, patch) {
      if (!can(actorId, 'settings')) return { ok: false, error: 'forbidden' };
      const next = U.clone(S());
      for (const [k, v] of Object.entries(patch || {})) next[k] = typeof v === 'object' && v && !Array.isArray(v) ? Object.assign({}, next[k], v) : v;
      const errors = BD.policy.validate(next.policy).map((e) => Object.assign({ section: 'policy' }, e));
      const bh = next.businessHours;
      if (!/^\d\d:\d\d$/.test(bh.open) || !/^\d\d:\d\d$/.test(bh.close) || bh.open >= bh.close) errors.push({ section: 'hours', field: 'close', key: 'err.hoursOrder' });
      if (!bh.days.length) errors.push({ section: 'hours', field: 'days', key: 'err.noDays' });
      try { new Intl.DateTimeFormat('en', { timeZone: bh.timezone }); } catch (e) { errors.push({ section: 'hours', field: 'timezone', key: 'err.timezone' }); }
      const fbReg = BD.languages.get(next.fallbackLocale, next);
      if (!fbReg || !fbReg.enabled || !fbReg.caps.response) errors.push({ section: 'languages', field: 'fallbackLocale', key: 'err.fallbackNotAnswerable' });
      const rd = next.privacy.retentionDays;
      if (!(Number.isInteger(rd) && rd >= 1 && rd <= 365)) errors.push({ section: 'privacy', field: 'retentionDays', key: 'err.retention' });
      if (errors.length) return { ok: false, errors };
      state.settings = next;
      audit(actorId, 'settings.updated', Object.keys(patch || {}).join(', '));
      emit('change', { settings: true });
      return { ok: true };
    }

    /**
     * Record that a fluent speaker checked a draft language. Supervisors and admins only.
     * input: { reviewer, parts: ['replies'|'answers'|'ui'], confirmed: true, note? }
     */
    function recordLanguageReview(actorId, code, input) {
      if (!can(actorId, 'review')) return { ok: false, error: 'forbidden' };
      const base = BD.languages.REGISTRY.find((l) => l.code === code);
      if (!base) return { ok: false, error: 'not_found' };
      if (base.quality !== 'draft') return { ok: false, error: 'err.reviewNotDraft' };
      const inp = input || {};
      const reviewer = String(inp.reviewer || '').trim().slice(0, 80);
      const allowed = ['replies', 'answers'].concat(base.caps.chatUI ? ['ui'] : []);
      const parts = [...new Set(inp.parts || [])].filter((x) => allowed.includes(x));
      const errors = [];
      if (reviewer.length < 2) errors.push({ field: 'reviewer', key: 'err.reviewerName' });
      if (!parts.length) errors.push({ field: 'parts', key: 'err.reviewParts' });
      if (inp.confirmed !== true) errors.push({ field: 'confirmed', key: 'err.reviewConfirm' });
      if (errors.length) return { ok: false, errors };
      const S0 = S();
      S0.languageReviews = Object.assign({}, S0.languageReviews);
      S0.languageReviews[code] = { status: 'reviewed', reviewer, parts, note: String(inp.note || '').trim().slice(0, 280), at: now(), recordedBy: actorId };
      audit(actorId, 'language.reviewed', code + ' · ' + parts.join('+') + ' · by ' + reviewer);
      emit('change', { settings: true });
      return { ok: true };
    }

    function clearLanguageReview(actorId, code) {
      if (!can(actorId, 'review')) return { ok: false, error: 'forbidden' };
      const S0 = S();
      if (!S0.languageReviews || !S0.languageReviews[code]) return { ok: false, error: 'not_found' };
      S0.languageReviews = Object.assign({}, S0.languageReviews);
      delete S0.languageReviews[code];
      audit(actorId, 'language.review_cleared', code);
      emit('change', { settings: true });
      return { ok: true };
    }

    /** Demo control: pretend the team is online/offline regardless of the schedule. Any role. */
    function setSimulatedHours(actorId, mode) {
      if (!['live', 'open', 'closed'].includes(mode)) return { ok: false, error: 'invalid' };
      if (!userById(actorId)) return { ok: false, error: 'forbidden' };
      state.settings.simulateHours = mode;
      audit(actorId, 'demo.hours', mode);
      emit('change', { settings: true });
      return { ok: true };
    }

    retrain();

    // ---------------------------------------------------------------- workflow actions (local demo only)
    /**
     * Applies one internal BridgeDesk action from a live workflow run. The workflow was activated by an
     * admin; every change is audited as the workflow and logged on the conversation. There is no action
     * here that moves money, freezes a card, changes an account or closes a conversation.
     */
    function workflowAction(convId, eff, wfName) {
      const who = 'workflow: ' + String(wfName || '').slice(0, 60);
      const conv = convId ? conversation(convId) : null;
      const log = (text) => { if (conv) { conv.workflowLog = conv.workflowLog || []; conv.workflowLog.push({ at: now(), workflow: wfName, text }); if (conv.workflowLog.length > 30) conv.workflowLog.shift(); } };
      const needConv = !['request_knowledge_review'].includes(eff.action);
      if (needConv && !conv) return { ok: false, error: 'not_found' };
      switch (eff.action) {
        case 'set_priority': {
          if (!BD.policy.PRIORITIES.includes(eff.priority)) return { ok: false, error: 'invalid' };
          const lowering = BD.policy.PRIORITIES.indexOf(eff.priority) < BD.policy.PRIORITIES.indexOf(conv.priority);
          if (lowering && conv.handoff && conv.handoff.reasonCode === 'high_risk') return { ok: false, error: 'safety_priority' };
          conv.priority = eff.priority; log('priority:' + eff.priority); break;
        }
        case 'set_tag': conv.tags = [...new Set((conv.tags || []).concat([String(eff.tag).slice(0, 30)]))].slice(0, 8); log('tag:' + eff.tag); break;
        case 'add_note': log('note:' + String(eff.text || '').slice(0, 500)); break;
        case 'assign_team': conv.team = eff.team; log('team:' + eff.team); break;
        case 'queue_handoff': {
          conv.team = eff.team;
          if (conv.mode !== 'human' && conv.status !== 'resolved') {
            handoff(conv, { reasonCode: 'workflow', rule: 'WF', intentId: conv.intentId, priority: conv.priority, analysis: null, quiet: true }, chatLocale(conv.lang));
          }
          if (conv.handoff && eff.summary) conv.handoff.workflowSummary = String(eff.summary).slice(0, 400);
          log('queued:' + eff.team);
          break;
        }
        case 'draft_reply': conv.drafts = (conv.drafts || []).concat([{ at: now(), by: who, text: String(eff.text || '').slice(0, 1000) }]).slice(-5); log('draft'); break;
        case 'send_ack': bot(conv, chatLocale(eff.language), 'notice', String(eff.text || '').slice(0, 600), { workflow: wfName }); log('ack:' + eff.language); break;
        case 'request_knowledge_review': {
          const q = BD.pii.scan(String(eff.question || ''), S().privacy.patterns);
          const an = BD.pii.scan(String(eff.answer || ''), S().privacy.patterns);
          if (!q.masked.trim() || !an.masked.trim()) return { ok: false, error: 'err.required' };
          const sug = {
            id: nextId('sug', 'S'), status: 'pending', convId: convId || null, locale: eff.locale || 'en', intentId: null,
            proposedBy: who, proposedAt: now(), question: q.masked.slice(0, 300), answer: an.masked.slice(0, MAX_LEN), piiRemoved: [...new Set(q.findings.concat(an.findings).map((f) => f.type))],
            history: [{ at: now(), actor: who, action: 'proposed by a workflow after a reviewer approved the request' }],
          };
          state.kb.suggestions.unshift(sug);
          log('suggestion:' + sug.id);
          break;
        }
        default: return { ok: false, error: 'invalid' };
      }
      audit(who, 'workflow.' + eff.action, convId || '');
      emit('change', { convId });
      return { ok: true };
    }

    // Public calls that also signal workflow triggers.
    const custCount = (conv) => (conv ? conv.messages.filter((m) => m.from === 'customer').length : 0);
    function receiveAndSignal(convId, rawText, o2) {
      const conv = conversation(convId);
      const before = custCount(conv);
      const r = receive(convId, rawText, o2);
      if (custCount(conversation(convId)) > before) {
        if (before === 0) emit('event', { kind: 'conversation.created', convId });
        emit('event', { kind: 'message', convId });
      }
      return r;
    }
    function assignAndSignal(convId, userId, actorId) {
      const r = assign(convId, userId, actorId);
      if (r.ok && userId) emit('event', { kind: 'conversation.assigned', convId });
      return r;
    }
    function priorityAndSignal(convId, priority, actorId) {
      const conv = conversation(convId);
      const previous = conv && conv.priority;
      const r = setPriority(convId, priority, actorId);
      if (r.ok && previous !== priority) emit('event', { kind: 'priority.changed', convId, previous });
      return r;
    }
    function statusAndSignal(convId, status, actorId) {
      const r = setStatus(convId, status, actorId);
      if (r.ok && status === 'resolved') emit('event', { kind: 'conversation.resolved', convId });
      return r;
    }
    function resolveAndSignal(convId, actorId, o4) {
      const r = resolve(convId, actorId, o4);
      if (r.ok || r.resolved) emit('event', { kind: 'conversation.resolved', convId });
      if (r.ok && r.suggestion) emit('event', { kind: 'suggestion.created', convId, suggestionId: r.suggestion.id });
      return r;
    }
    function proposeAndSignal(convId, actorId, p) {
      const r = proposeKnowledge(convId, actorId, p);
      if (r.ok) emit('event', { kind: 'suggestion.created', convId, suggestionId: r.suggestion.id });
      return r;
    }

    return {
      state, clock, provider, adapters,
      on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
      retrain, conversation, customerOf, userById, can, intentById, articleForIntent, intentMap,
      activeConversation, startConversation, setPreferredLanguage, receive: receiveAndSignal, choose,
      analyzeText: (text, convId) => analyze(BD.pii.scan(text, S().privacy.patterns).nlpText, conversation(convId) || { lang: null, customerId: null }),
      waitStatus, queuePosition, isOpen, nextOpen, composeSummary, suggestReplies,
      assign: assignAndSignal, setStatus: statusAndSignal, setPriority: priorityAndSignal, markRead, agentReply, resolve: resolveAndSignal,
      proposeKnowledge: proposeAndSignal, reviewSuggestion, workflowAction, saveArticle, setVariantStatus,
      revealPii, applyRetention, updateSettings, setSimulatedHours, recordLanguageReview, clearLanguageReview, renderBody, agentHoursText, formatWhen,
      interpretReply, MAX_LEN, PERMS,
    };
  }

  BD.engine = { createEngine };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
