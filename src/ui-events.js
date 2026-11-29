/**
 * OfferTrust — UI Events & DOM Cache Module
 * Debouncing, event delegation, and leak-free listener attachments
 * @module ui-events
 */

import { EventListenerRegistry } from './cache.js';

export const eventRegistry = new EventListenerRegistry();

/**
 * Debounce helper for search and real-time input fields
 * @param {Function} fn
 * @param {number} delayMs
 * @returns {Function}
 */
export function debounce(fn, delayMs = 250) {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
      timer = null;
    }, delayMs);
  };
}

/**
 * Cache for DOM elements to avoid repetitive querySelector calls
 */
export class DOMCache {
  constructor() {
    this.cache = new Map();
  }

  get(id) {
    if (!this.cache.has(id)) {
      const el = document.getElementById(id);
      if (el) this.cache.set(id, el);
    }
    return this.cache.get(id) || null;
  }

  clear() {
    this.cache.clear();
  }
}

export const dom = new DOMCache();
