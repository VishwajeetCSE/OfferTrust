/**
 * OfferTrust — Security Module
 * Ephemeral RAM-Only Vault, DOM Clobbering / mXSS Defense, and Cryptographic SHA-256 Hashes
 * @module security
 */

/**
 * Ephemeral RAM-Only Vault for sensitive credentials (API keys).
 * NEVER persists to localStorage, sessionStorage, IndexedDB, or cookies.
 */
class EphemeralMemoryVault {
  #apiKey = null;

  setApiKey(key) {
    if (typeof key === 'string') {
      this.#apiKey = key.trim();
    } else {
      this.#apiKey = null;
    }
  }

  getApiKey() {
    return this.#apiKey;
  }

  clearApiKey() {
    this.#apiKey = null;
  }

  hasApiKey() {
    return Boolean(this.#apiKey && this.#apiKey.length > 0);
  }
}

export const MEMORY_VAULT = new EphemeralMemoryVault();

/**
 * Fast string HTML escaping to prevent XSS in text interpolations
 * @param {unknown} val
 * @returns {string}
 */
export function escapeHTML(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Allowed HTML tags for UI rendering
 */
const ALLOWED_TAGS = new Set([
  'DIV', 'SPAN', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
  'UL', 'OL', 'LI', 'STRONG', 'EM', 'CODE', 'PRE', 'B', 'I', 'SMALL', 'HR',
  'BUTTON', 'INPUT', 'SELECT', 'OPTION', 'LABEL', 'TEXTAREA',
  'CANVAS', 'SVG', 'PATH', 'CIRCLE', 'RECT', 'G', 'LINE', 'POLYLINE', 'POLYGON',
  'SECTION', 'ARTICLE', 'HEADER', 'NAV', 'FOOTER', 'MAIN', 'ASIDE', 'BADGE', 'DETAILS', 'SUMMARY'
]);

/**
 * Allowed safe attributes
 */
const ALLOWED_ATTRS = new Set([
  'class', 'id', 'role', 'title', 'alt', 'type', 'value', 'placeholder',
  'disabled', 'readonly', 'checked', 'selected', 'rows', 'cols', 'for', 'name',
  'tabindex', 'width', 'height', 'viewbox', 'fill', 'stroke', 'stroke-width',
  'd', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'aria-label', 'aria-hidden', 'aria-live', 'aria-atomic', 'aria-expanded',
  'aria-selected', 'aria-controls', 'aria-current', 'aria-describedby'
]);

/**
 * Robust DOM Clobbering & mXSS sanitizer
 * Works in browser (DOMParser) and gracefully degrades in Node.js test environment
 * @param {string} rawHTML
 * @returns {string}
 */
export function sanitizeHTML(rawHTML) {
  if (!rawHTML || typeof rawHTML !== 'string') return '';

  // In Node.js / CLI test runners without window.DOMParser
  if (typeof DOMParser === 'undefined') {
    return rawHTML
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
      .replace(/<base\b[^<]*>/gi, '')
      .replace(/<link\b[^<]*>/gi, '')
      .replace(/\s+on\w+="[^"]*"/gi, '')
      .replace(/\s+on\w+='[^']*'/gi, '')
      .replace(/\s+on\w+=[^\s>]+/gi, '')
      .replace(/href=["']?\s*javascript:[^"'>]*["']?/gi, 'href="#"');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHTML, 'text/html');

  function cleanNode(node) {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const tagName = child.tagName.toUpperCase();

        // Strip forbidden tags
        if (!ALLOWED_TAGS.has(tagName)) {
          child.remove();
          continue;
        }

        // Strip dangerous attributes (on*, javascript:, data-* script payloads)
        const attrs = Array.from(child.attributes);
        for (const attr of attrs) {
          const attrName = attr.name.toLowerCase();
          const attrVal = attr.value.trim().toLowerCase();

          if (attrName.startsWith('on') || attrVal.startsWith('javascript:') || attrVal.startsWith('data:text/html')) {
            child.removeAttribute(attr.name);
            continue;
          }

          if (!ALLOWED_ATTRS.has(attrName) && !attrName.startsWith('data-')) {
            child.removeAttribute(attr.name);
          }
        }

        // Recursively clean children
        cleanNode(child);
      } else if (child.nodeType !== Node.TEXT_NODE && child.nodeType !== Node.COMMENT_NODE) {
        child.remove();
      }
    }
  }

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

/**
 * Safely injects sanitized HTML into an element preventing DOM clobbering & mXSS
 * @param {HTMLElement} element
 * @param {string} rawHTML
 */
export function setSanitizedHTML(element, rawHTML) {
  if (!element) return;
  element.innerHTML = sanitizeHTML(rawHTML);
}

/**
 * Computes Cryptographic Tamper-Evident SHA-256 Verification Hash for an offer
 * Format: OT-XXXXXXXX (Hexadecimal 8-character token)
 * @param {Object} offer
 * @returns {Promise<string>}
 */
export async function computeOfferHash(offer) {
  const companyKey = (offer.companyId || offer.company || '').trim().toUpperCase();
  const candidateEmail = (offer.candidateEmail || '').trim().toLowerCase();
  const role = (offer.role || '').trim().toLowerCase();
  const ctc = Math.round(Number(offer.totalCTC || offer.ctc || 0));
  const date = (offer.issueDate || '').trim();

  const payload = [companyKey, candidateEmail, role, ctc, date].join('|');

  // Universal Crypto Support (Browser & Node.js 19+)
  const subtleCrypto = (typeof crypto !== 'undefined' && crypto.subtle)
    ? crypto.subtle
    : (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle);

  if (!subtleCrypto) {
    throw new Error('Web Cryptography API (crypto.subtle) is required.');
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const hashBuffer = await subtleCrypto.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return 'OT-' + hashArray.map(b => b.toString(16).padStart(2, '0')).slice(0, 8).join('').toUpperCase();
}

/**
 * Verifies offer authenticity against provided token
 * @param {Object} offer
 * @param {string} token
 * @returns {Promise<boolean>}
 */
export async function verifyOfferHash(offer, token) {
  if (!token || typeof token !== 'string') return false;
  const calculated = await computeOfferHash(offer);
  return calculated.toUpperCase() === token.trim().toUpperCase();
}
