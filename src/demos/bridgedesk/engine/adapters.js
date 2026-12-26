/*
 * Integration adapters. In this demo every integration is a clearly labelled MOCK that changes
 * only the local demo state. Production seam: replace each object with a client that calls the
 * real service from a server (never from the browser with a secret key), keeping the same
 * method names and return shapes:
 *
 *   payments.quote(customer, contact, amount) -> { fee, rate, payout, total, currency, etaMinutes }
 *   payments.send(customer, contact, amount)  -> { ok, transfer } | { ok: false, error }
 *   orders.cancel(customer, orderId)          -> { ok, order } | { ok: false, error }
 *   cards.freeze(customer)                    -> { ok } | { ok: false, error }
 *   translation                               -> not configured; the product never machine-translates
 *                                               approved answers on its own.
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  function createMockAdapters(getState, clock) {
    const settings = () => getState().settings;
    const round2 = (n) => Math.round(n * 100) / 100;

    const payments = {
      label: 'Mock payments (demo state only)',
      available: () => settings().integrations.payments !== 'off',
      quote(customer, contact, amount) {
        const p = settings().pricing;
        const rate = p.rates[contact.currency] || 1;
        return {
          fee: p.fee,
          rate,
          payout: round2(amount * rate),
          total: round2(amount + p.fee),
          currency: contact.currency,
          walletCurrency: p.walletCurrency,
          etaMinutes: p.etaMinutes,
        };
      },
      send(customer, contact, amount) {
        if (settings().integrations.payments === 'off') return { ok: false, error: 'unavailable' };
        if (settings().integrations.payments === 'mock_failing') return { ok: false, error: 'provider_error' };
        const q = payments.quote(customer, contact, amount);
        if (q.total > customer.wallet.balance) return { ok: false, error: 'insufficient_balance' };
        const st = getState();
        const transfer = {
          id: 'TX-' + String(++st.counters.tx),
          contactId: contact.id, amount, fee: q.fee, rate: q.rate, payout: q.payout, currency: q.currency,
          at: clock.now(), status: 'processing',
        };
        customer.wallet.balance = round2(customer.wallet.balance - q.total);
        customer.transfers.push(transfer);
        return { ok: true, transfer };
      },
      /** Status as of now: transfers credit after the quoted ETA in this demo. */
      statusOf(transfer) {
        if (transfer.status === 'processing' && clock.now() - transfer.at >= settings().pricing.etaMinutes * 60000) return 'credited';
        return transfer.status;
      },
    };

    const orders = {
      label: 'Mock order system (demo state only)',
      available: () => settings().integrations.orders !== 'off',
      cancel(customer, orderId) {
        if (settings().integrations.orders === 'off') return { ok: false, error: 'unavailable' };
        if (settings().integrations.orders === 'mock_failing') return { ok: false, error: 'provider_error' };
        const order = customer.orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: 'not_found' };
        if (order.status !== 'processing') return { ok: false, error: 'not_cancellable' };
        order.status = 'cancelled';
        order.cancelledAt = clock.now();
        return { ok: true, order };
      },
    };

    const cards = {
      label: 'Mock card controls (demo state only)',
      available: () => settings().integrations.cardControls !== 'off',
      freeze(customer) {
        if (!cards.available()) return { ok: false, error: 'unavailable' };
        if (settings().integrations.cardControls === 'mock_failing') return { ok: false, error: 'provider_error' };
        customer.cardFrozen = true;
        return { ok: true };
      },
    };

    const translation = { label: 'Not configured', available: () => false };

    return { payments, orders, cards, translation };
  }

  /** Browser speech recognition, if the browser provides it. Needs a network connection in Chrome. */
  function speechSupport(win) {
    const w = win || (typeof window !== 'undefined' ? window : null);
    const Ctor = w && (w.SpeechRecognition || w.webkitSpeechRecognition);
    return { supported: !!Ctor, Ctor: Ctor || null };
  }

  BD.adapters = { createMockAdapters, speechSupport };
  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
