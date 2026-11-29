/**
 * OfferTrust — Cache & Memory Leak Prevention Module
 * LRU / TTL Cache and EventListenerRegistry for zero detached-DOM leaks
 * @module cache
 */

/**
 * LRU Cache with optional TTL eviction
 * @template K, V
 */
export class LRUCache {
  /**
   * @param {number} [maxCapacity=100]
   * @param {number} [defaultTtlMs=0] 0 = no expiration
   */
  constructor(maxCapacity = 100, defaultTtlMs = 0) {
    this.maxCapacity = Math.max(1, maxCapacity);
    this.defaultTtlMs = defaultTtlMs;
    this.cache = new Map();
  }

  /**
   * @param {K} key
   * @returns {V | null}
   */
  get(key) {
    if (!this.cache.has(key)) return null;

    const entry = this.cache.get(key);
    const now = Date.now();

    // TTL Check
    if (entry.expiresAt > 0 && now > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    // Refresh LRU order (delete & re-insert)
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.value;
  }

  /**
   * @param {K} key
   * @param {V} value
   * @param {number} [ttlMs]
   */
  set(key, value, ttlMs) {
    const effectiveTtl = ttlMs !== undefined ? ttlMs : this.defaultTtlMs;
    const expiresAt = effectiveTtl > 0 ? Date.now() + effectiveTtl : 0;

    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxCapacity) {
      // Evict oldest item (first key in map iterator)
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, { value, expiresAt });
  }

  /**
   * @param {K} key
   * @returns {boolean}
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * @param {K} key
   * @returns {boolean}
   */
  delete(key) {
    return this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }

  get size() {
    return this.cache.size;
  }
}

/**
 * EventListenerRegistry to prevent detached-DOM memory leaks in single-page apps.
 */
export class EventListenerRegistry {
  constructor() {
    /** @type {Array<{ target: EventTarget, event: string, handler: Function, options: any }>} */
    this.listeners = [];
  }

  /**
   * Registers and attaches an event listener
   * @param {EventTarget} target
   * @param {string} event
   * @param {Function} handler
   * @param {any} [options]
   */
  on(target, event, handler, options = false) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(event, handler, options);
    this.listeners.push({ target, event, handler, options });
  }

  /**
   * Removes specific listener
   * @param {EventTarget} target
   * @param {string} event
   * @param {Function} handler
   */
  off(target, event, handler) {
    if (!target || typeof target.removeEventListener !== 'function') return;
    target.removeEventListener(event, handler);
    this.listeners = this.listeners.filter(
      l => !(l.target === target && l.event === event && l.handler === handler)
    );
  }

  /**
   * Removes all listeners for a given target, or all registered listeners
   * @param {EventTarget} [target]
   */
  cleanup(target) {
    if (target) {
      const remaining = [];
      for (const l of this.listeners) {
        if (l.target === target) {
          l.target.removeEventListener(l.event, l.handler, l.options);
        } else {
          remaining.push(l);
        }
      }
      this.listeners = remaining;
    } else {
      for (const l of this.listeners) {
        if (l.target && typeof l.target.removeEventListener === 'function') {
          l.target.removeEventListener(l.event, l.handler, l.options);
        }
      }
      this.listeners = [];
    }
  }
}
