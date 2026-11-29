/**
 * OfferTrust — UI Accessibility Module (WCAG 2.1 AA Compliant)
 * Roving tabindex, modal focus trapping, and screen reader live announcer
 * @module ui-accessibility
 */

/**
 * Announces dynamic updates to assistive technology via the #sr-announcer live region
 * @param {string} message
 * @param {'polite' | 'assertive'} [priority='polite']
 */
export function announceToSR(message, priority = 'polite') {
  if (!message || typeof document === 'undefined') return;

  let announcer = document.getElementById('sr-announcer');
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.id = 'sr-announcer';
    announcer.className = 'sr-only';
    announcer.setAttribute('aria-live', priority);
    announcer.setAttribute('aria-atomic', 'true');
    document.body.appendChild(announcer);
  } else {
    announcer.setAttribute('aria-live', priority);
  }

  // Clear and update to trigger screen reader dispatch
  announcer.textContent = '';
  setTimeout(() => {
    announcer.textContent = message;
  }, 50);
}

/**
 * Implements WAI-ARIA roving tabindex for a tablist
 * Handles ArrowLeft, ArrowRight, Home, and End keyboard navigation
 * @param {HTMLElement} tablist
 * @param {Function} onSelect Callback when a new tab is activated
 */
export function setupRovingTabindex(tablist, onSelect) {
  if (!tablist) return;

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  if (tabs.length === 0) return;

  tablist.addEventListener('keydown', (e) => {
    const currentTab = document.activeElement;
    const currentIndex = tabs.indexOf(currentTab);
    if (currentIndex === -1) return;

    let targetIndex = -1;

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        targetIndex = (currentIndex + 1) % tabs.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        e.preventDefault();
        targetIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        targetIndex = tabs.length - 1;
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (typeof onSelect === 'function') {
          onSelect(currentTab.getAttribute('data-tab'));
        }
        return;
      default:
        return;
    }

    if (targetIndex !== -1) {
      tabs.forEach((t, i) => {
        if (i === targetIndex) {
          t.setAttribute('tabindex', '0');
          t.focus();
        } else {
          t.setAttribute('tabindex', '-1');
        }
      });

      if (typeof onSelect === 'function') {
        onSelect(tabs[targetIndex].getAttribute('data-tab'));
      }
    }
  });
}

/**
 * Traps keyboard focus within an active modal dialog
 * @param {HTMLElement} modal
 * @returns {Function} Cleanup function to restore previous focus
 */
export function trapFocus(modal) {
  if (!modal) return () => {};

  const previouslyFocused = document.activeElement;
  const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  const focusableElements = Array.from(modal.querySelectorAll(focusableSelector));

  if (focusableElements.length > 0) {
    focusableElements[0].focus();
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      const freshFocusable = Array.from(modal.querySelectorAll(focusableSelector));
      if (freshFocusable.length === 0) return;

      const firstEl = freshFocusable[0];
      const lastEl = freshFocusable[freshFocusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    } else if (e.key === 'Escape') {
      const closeBtn = modal.querySelector('[data-close-modal]');
      if (closeBtn) closeBtn.click();
    }
  };

  modal.addEventListener('keydown', handleKeyDown);

  return () => {
    modal.removeEventListener('keydown', handleKeyDown);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus();
    }
  };
}
