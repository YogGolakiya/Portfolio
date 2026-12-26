/*
 * BridgeDesk core utilities. Loaded first. Works as a classic browser script (so the app runs
 * from file:// with no build step) and in Node for tests (files attach to globalThis.BD).
 */
(function (root) {
  'use strict';
  const BD = (root.BD = root.BD || {});

  const DIGIT_BLOCKS = [0x0660, 0x06f0, 0x0966, 0x0d66, 0x0be6, 0x09e6]; // Arabic-Indic, Persian, Devanagari, Malayalam, Tamil, Bengali

  BD.util = {
    /** Replace digits from other scripts with ASCII digits so numbers parse the same everywhere. */
    asciiDigits(text) {
      return String(text).replace(/[٠-٩۰-۹०-९൦-൯௦-௯০-৯]/g, (ch) => {
        const code = ch.charCodeAt(0);
        for (const base of DIGIT_BLOCKS) if (code >= base && code <= base + 9) return String(code - base);
        return ch;
      });
    },

    clean(text) {
      return String(text == null ? '' : text)
        .normalize('NFC')
        .replace(/[​-‍﻿]/g, '') // zero-width characters
        .replace(/\s+/g, ' ')
        .trim();
    },

    id(prefix, n) {
      return prefix + '-' + String(n).padStart(4, '0');
    },

    clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    },

    escapeHtml(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    },

    /** Locale-aware money. Falls back to a plain format if Intl lacks the locale. */
    money(value, currency, locale) {
      try {
        return new Intl.NumberFormat(locale || 'en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
      } catch (e) {
        return currency + ' ' + Number(value).toFixed(2);
      }
    },

    number(value, locale, digits) {
      try {
        return new Intl.NumberFormat(locale || 'en', { maximumFractionDigits: digits == null ? 2 : digits }).format(value);
      } catch (e) {
        return String(value);
      }
    },

    dateTime(ts, locale, opts) {
      try {
        return new Intl.DateTimeFormat(locale || 'en', opts || { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts));
      } catch (e) {
        return new Date(ts).toISOString();
      }
    },

    /** Human duration like "3.2 s", "4 min" or "2 h 10 min". */
    duration(ms) {
      if (ms < 60000) return (Math.max(0, ms) / 1000).toFixed(ms < 10000 ? 1 : 0) + ' s';
      const m = Math.max(0, Math.round(ms / 60000));
      if (m < 60) return m + ' min';
      const h = Math.floor(m / 60);
      return h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
    },

    median(values) {
      if (!values.length) return null;
      const s = [...values].sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    },

    /** Clock that tests and the "simulate hours" demo control can override. */
    createClock(fixed) {
      let offset = 0;
      let frozen = fixed == null ? null : fixed;
      return {
        now: () => (frozen != null ? frozen : Date.now() + offset),
        set: (ts) => { frozen = ts; },
        advance: (ms) => { if (frozen != null) frozen += ms; else offset += ms; },
        release: () => { frozen = null; },
      };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = BD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
