/**
 * OfferTrust — Main Application Orchestrator
 * Connects Candidate, HR, Verification, Placement, and Blacklist Portals with Zero Dependencies
 * @module app
 */

import {
  INITIAL_DEMO_OFFERS,
  INITIAL_DEMO_CANDIDATES,
  VERIFIED_EMPLOYERS,
  INITIAL_BLACKLIST_ENTRIES,
  MEMORY_VAULT,
  setSanitizedHTML,
  escapeHTML,
  eventRegistry,
  dom,
  setupRovingTabindex,
  trapFocus,
  announceToSR,
  renderCandidatePortal,
  renderHrPortal,
  renderLookupResults,
  renderVerificationPortal,
  renderVerificationResult,
  renderPlacementDashboard,
  renderCompensationChart,
  renderBlacklistPortal,
  renderDualAcceptanceWarnings,
  renderAiAuditModalContent,
  detectDuplicateJoining,
  detectDuplicateSubmissions,
  getSalaryDistributionBins,
  parseRawOfferLetter,
  createVerifiableOffer,
  verifyOfferIntegrity,
  updateCandidateConsent,
  revokeCandidateConsent,
  createFraudReport,
  updateReportStatus,
  analyzeOfferWithAI
} from './src/index.js';

/**
 * Global Local-First State Store
 */
class OfferTrustApp {
  constructor() {
    this.offers = JSON.parse(JSON.stringify(INITIAL_DEMO_OFFERS));
    this.candidates = JSON.parse(JSON.stringify(INITIAL_DEMO_CANDIDATES));
    this.employers = JSON.parse(JSON.stringify(VERIFIED_EMPLOYERS));
    this.blacklist = JSON.parse(JSON.stringify(INITIAL_BLACKLIST_ENTRIES));
    this.activeCandidateEmail = 'vishwajeet@university.edu';
    this.activeTab = 'candidate';
    this.theme = 'dark';
    this.activeModalCleanup = null;
  }

  init() {
    this.setupTheme();
    this.setupNavigation();
    this.setupCandidateSelector();
    this.setupKeyVaultModal();
    this.setupDelegatedEvents();
    this.refreshDualCollisions();
    this.renderCurrentTab();
    announceToSR('Welcome to OfferTrust — Transparent and Verified Recruitment Portal initialized.');
  }

  setupTheme() {
    const btn = dom.get('btn-theme-toggle');
    if (!btn) return;

    btn.addEventListener('click', () => {
      this.theme = this.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', this.theme);
      announceToSR(`Switched to ${this.theme} mode`);
    });
  }

  setupNavigation() {
    const tablist = document.querySelector('.tablist');
    if (!tablist) return;

    setupRovingTabindex(tablist, (targetTab) => {
      this.switchTab(targetTab);
    });

    // Click handler for tabs
    tablist.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[role="tab"]');
      if (tabBtn) {
        const targetTab = tabBtn.getAttribute('data-tab');
        this.switchTab(targetTab);
      }
    });
  }

  switchTab(tabId) {
    if (!tabId || tabId === this.activeTab) return;
    this.activeTab = tabId;

    // Update Tab Buttons
    document.querySelectorAll('[role="tab"]').forEach(btn => {
      const isTarget = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
      btn.setAttribute('tabindex', isTarget ? '0' : '-1');
    });

    // Update Panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      const isTarget = panel.id === `tab-${tabId}`;
      panel.classList.toggle('active', isTarget);
      if (isTarget) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', '');
      }
    });

    this.renderCurrentTab();
    announceToSR(`Navigated to ${tabId} tab`);
  }

  setupCandidateSelector() {
    const select = dom.get('select-candidate');
    if (!select) return;

    select.addEventListener('change', (e) => {
      this.activeCandidateEmail = e.target.value;
      this.refreshDualCollisions();
      if (this.activeTab === 'candidate') {
        this.renderCandidateTab();
      }
      announceToSR(`Active candidate switched to ${this.activeCandidateEmail}`);
    });
  }

  refreshDualCollisions() {
    const container = dom.get('dual-collision-container');
    if (!container) return;

    // Check collisions across current candidate's accepted/joined offers + cross-account duplicates
    const candidateOffers = this.offers.filter(
      o => o.candidateEmail?.toLowerCase() === this.activeCandidateEmail.toLowerCase()
    );
    const collisions = [
      ...detectDuplicateJoining(candidateOffers),
      ...detectDuplicateSubmissions(this.offers)
    ];
    renderDualAcceptanceWarnings(collisions, container);
  }

  renderCurrentTab() {
    switch (this.activeTab) {
      case 'candidate':
        this.renderCandidateTab();
        break;
      case 'hr':
        this.renderHrTab();
        break;
      case 'verify':
        this.renderVerifyTab();
        break;
      case 'placement':
        this.renderPlacementTab();
        break;
      case 'blacklist':
        this.renderBlacklistTab();
        break;
    }
  }

  renderCandidateTab() {
    const container = dom.get('tab-candidate');
    const candidate = this.candidates.find(c => c.email.toLowerCase() === this.activeCandidateEmail.toLowerCase());
    renderCandidatePortal(this.offers, this.activeCandidateEmail, container, candidate);
    this.bindCandidateTabEvents(container);
  }

  bindCandidateTabEvents(container) {
    if (!container) return;

    // Sample Fill Buttons
    const btnLegit = dom.get('btn-load-sample-legit');
    const btnFraud = dom.get('btn-load-sample-fraud');
    const textarea = dom.get('offer-raw-text');

    if (btnLegit && textarea) {
      btnLegit.addEventListener('click', () => {
        textarea.value = `Company: Google India Pvt Ltd
Designation: Software Development Engineer - I
Candidate: ${this.activeCandidateEmail}
Total CTC: 28,00,000 LPA
Fixed Salary: 23,00,000 LPA
Variable Bonus: 5,00,000 LPA
Joining Date: 2027-02-15
CIN: U72900KA2003PTC033028
Notice Period: 30 days
Service Agreement: 0 months`;
      });
    }

    if (btnFraud && textarea) {
      btnFraud.addEventListener('click', () => {
        textarea.value = `Company: Apex Global Tech Solutions
Designation: Senior Lead Data Scientist
Candidate: ${this.activeCandidateEmail}
Total CTC: 85,00,000 LPA
Fixed Salary: 50,00,000 LPA
Variable Bonus: 20,00,000 LPA
Joining Date: 2027-01-25
CIN: UNREGISTERED
HR Contact: hr-director-apex@gmail.com
Notice Period: 120 days
Service Agreement: 36 months bond`;
      });
    }

    // File Upload (.txt, .json, .pdf)
    const fileInput = document.getElementById('offer-file-upload');
    if (fileInput && textarea) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          textarea.value = typeof reader.result === 'string' ? reader.result : '';
          announceToSR(`Loaded offer file ${file.name}`);
        };
        reader.readAsText(file);
      });
    }

    // Ingest Form Submit
    const form = dom.get('offer-ingest-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = textarea ? textarea.value.trim() : '';
        const feedback = dom.get('ingest-feedback');

        if (!text) {
          if (feedback) setSanitizedHTML(feedback, `<div class="alert alert-danger">Please enter offer letter text or paste JSON.</div>`);
          return;
        }

        const parsed = parseRawOfferLetter(text);
        if (parsed.error) {
          if (feedback) setSanitizedHTML(feedback, `<div class="alert alert-danger">${escapeHTML(parsed.error)}</div>`);
          return;
        }

        // Check arithmetic
        if (!parsed.arithmetic.isValid) {
          if (feedback) {
            setSanitizedHTML(feedback, `
              <div class="alert alert-danger">
                <strong>⚠️ Arithmetic Inconsistency Flagged!</strong><br>
                ${escapeHTML(parsed.arithmetic.message)}<br>
                <small>Offer arithmetic must balance before it can be verified as genuine.</small>
              </div>
            `);
          }
          return;
        }

        const newOffer = await createVerifiableOffer({
          ...parsed,
          candidateEmail: parsed.candidateEmail || this.activeCandidateEmail,
          candidateName: 'Candidate'
        });

        this.offers.unshift(newOffer);
        this.renderCandidateTab();
        this.refreshDualCollisions();
        announceToSR(`Offer from ${newOffer.company} verified and added with token ${newOffer.id}`);
      });
    }
  }

  renderHrTab() {
    const container = dom.get('tab-hr');
    renderHrPortal(this.offers, this.employers, container);
    this.bindHrTabEvents(container);
  }

  bindHrTabEvents(container) {
    if (!container) return;

    // Issue Offer Form
    const issueForm = dom.get('hr-issue-form');
    if (issueForm) {
      issueForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const employerId = dom.get('hr-employer-select').value;
        const employer = this.employers.find(emp => emp.id === employerId) || this.employers[0];
        const name = dom.get('hr-candidate-name').value.trim();
        const email = dom.get('hr-candidate-email').value.trim();
        const role = dom.get('hr-role-select').value;
        const totalCTC = Number(dom.get('hr-total-ctc').value);
        const fixedSalary = Number(dom.get('hr-fixed-salary').value);
        const variablePay = Number(dom.get('hr-variable-pay').value);
        const joiningDate = dom.get('hr-joining-date').value;
        const location = dom.get('hr-location').value.trim();
        const feedback = dom.get('hr-issue-feedback');

        // Arithmetic Check
        if (fixedSalary + variablePay !== totalCTC) {
          if (feedback) {
            setSanitizedHTML(feedback, `<div class="alert alert-danger">Arithmetic Error: Fixed (₹${escapeHTML(fixedSalary)}) + Variable (₹${escapeHTML(variablePay)}) !== Total CTC (₹${escapeHTML(totalCTC)})</div>`);
          }
          return;
        }

        const newOffer = await createVerifiableOffer({
          company: employer.name,
          companyId: employer.id,
          companyDomain: employer.domain,
          cin: employer.cin,
          candidateName: name,
          candidateEmail: email,
          role,
          totalCTC,
          fixedSalary,
          variablePay,
          location,
          joiningDate,
          hrEmail: `recruitment@${employer.domain}`
        });

        this.offers.unshift(newOffer);
        this.refreshDualCollisions();

        if (feedback) {
          setSanitizedHTML(feedback, `
            <div class="alert alert-success">
              ✅ <strong>Cryptographic Offer Issued Successfully!</strong><br>
              Token ID: <code>${escapeHTML(newOffer.id)}</code> &bull; SHA-256 Tamper-Proof Fingerprint generated.
            </div>
          `);
        }

        announceToSR(`Offer issued with verification token ${newOffer.id}`);
      });
    }

    // Candidate Cross-Offer Lookup Form
    const lookupForm = dom.get('hr-lookup-form');
    if (lookupForm) {
      lookupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = dom.get('lookup-candidate-email').value.trim().toLowerCase();
        const resultsContainer = dom.get('lookup-results');
        const candidateOffers = this.offers.filter(o => o.candidateEmail?.toLowerCase() === email);
        renderLookupResults(candidateOffers, resultsContainer);
        announceToSR(`Found ${candidateOffers.length} offers for ${email}`);
      });

      // Auto run on load with default value
      const emailInput = dom.get('lookup-candidate-email');
      if (emailInput && emailInput.value) {
        const candidateOffers = this.offers.filter(o => o.candidateEmail?.toLowerCase() === emailInput.value.toLowerCase());
        renderLookupResults(candidateOffers, dom.get('lookup-results'));
      }
    }
  }

  renderVerifyTab() {
    const container = dom.get('tab-verify');
    renderVerificationPortal(this.offers, container);
    this.bindVerifyTabEvents(container);
  }

  bindVerifyTabEvents(container) {
    if (!container) return;

    const verifyForm = dom.get('verify-form');
    const tokenInput = dom.get('verify-token-input');
    const resultBox = dom.get('verify-result-box');

    const executeVerify = async (token) => {
      const cleanToken = (token || '').trim().toUpperCase();
      const matchedOffer = this.offers.find(o => o.id.toUpperCase() === cleanToken);

      if (!matchedOffer) {
        renderVerificationResult(null, null, resultBox);
        announceToSR('Verification failed. Token not found.');
        return;
      }

      const integrity = await verifyOfferIntegrity(matchedOffer);
      renderVerificationResult(integrity, matchedOffer, resultBox);
      announceToSR(`Verification result: ${integrity.isValid ? 'Genuine' : 'Tampered'}`);
    };

    if (verifyForm && tokenInput) {
      verifyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        executeVerify(tokenInput.value);
      });
    }

    // Quick Sample Token Pills
    container.querySelectorAll('.token-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const token = pill.getAttribute('data-token');
        if (tokenInput) tokenInput.value = token;
        executeVerify(token);
      });
    });
  }

  renderPlacementTab() {
    const container = dom.get('tab-placement');
    renderPlacementDashboard(this.offers, this.candidates, container);
    const roleSelect = document.getElementById('benchmark-role-select');
    if (roleSelect) {
      roleSelect.addEventListener('change', (e) => {
        const canvas = document.getElementById('salary-dist-canvas');
        if (canvas) {
          const bins = getSalaryDistributionBins(e.target.value, this.offers);
          renderCompensationChart(canvas, bins);
        }
      });
    }
  }

  renderBlacklistTab() {
    const container = dom.get('tab-blacklist');
    renderBlacklistPortal(this.blacklist, container);

    const btnReport = dom.get('btn-open-report-modal');
    if (btnReport) {
      btnReport.addEventListener('click', () => {
        this.openModal('modal-report-fraud');
      });
    }
  }

  setupKeyVaultModal() {
    const btnOpen = dom.get('btn-open-key-vault');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        this.openModal('modal-api-key');
      });
    }

    const form = dom.get('vault-key-form');
    const input = dom.get('input-gemini-key');
    const feedback = dom.get('vault-feedback');
    const btnClear = dom.get('btn-clear-key');
    const statusText = dom.get('vault-status-text');

    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const key = input.value.trim();
        if (key) {
          MEMORY_VAULT.setApiKey(key);
          input.value = '';
          if (statusText) statusText.textContent = 'RAM Key Active 🟢';
          if (feedback) setSanitizedHTML(feedback, `<div class="alert alert-success">✅ API Key saved in ephemeral RAM. Cleared automatically on tab close.</div>`);
          announceToSR('API Key saved to ephemeral memory vault.');
        }
      });
    }

    if (btnClear) {
      btnClear.addEventListener('click', () => {
        MEMORY_VAULT.clearApiKey();
        if (statusText) statusText.textContent = 'RAM Vault';
        if (feedback) setSanitizedHTML(feedback, `<div class="alert alert-info">Memory Vault cleared. Reverted to offline heuristic assistant.</div>`);
        announceToSR('API Key removed from memory vault.');
      });
    }
  }

  setupDelegatedEvents() {
    // Global Click Delegation for Dynamic Action Buttons
    document.addEventListener('click', async (e) => {
      const target = e.target.closest('button, [data-action], [data-close-modal]');
      if (!target) return;

      // Close Modal
      if (target.hasAttribute('data-close-modal') || target.classList.contains('btn-close')) {
        this.closeAllModals();
        return;
      }

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (!action) return;

      if (action === 'set-consent') {
        const mode = target.getAttribute('data-mode');
        const offer = this.offers.find(o => o.id === id);
        if (offer) {
          updateCandidateConsent(offer, mode, 'Candidate');
          this.renderCandidateTab();
          announceToSR(`Consent mode updated to ${mode}`);
        }
      } else if (action === 'revoke-consent') {
        const offer = this.offers.find(o => o.id === id);
        if (offer) {
          revokeCandidateConsent(offer, 'Candidate');
          this.renderCandidateTab();
          announceToSR('Recruiter access revoked. Switched to Masked mode.');
        }
      } else if (action === 'view-audit') {
        const offer = this.offers.find(o => o.id === id);
        if (offer) {
          this.showAuditTrailModal(offer);
        }
      } else if (action === 'audit-ai') {
        const offer = this.offers.find(o => o.id === id);
        if (offer) {
          this.showAiAuditModal(offer);
        }
      } else if (action === 'update-status') {
        const newStatus = target.getAttribute('data-status');
        const report = this.blacklist.find(r => r.id === id);
        if (report) {
          updateReportStatus(report, newStatus, `Status updated by verification officer on ${new Date().toLocaleDateString()}`);
          this.renderBlacklistTab();
          announceToSR(`Report ${id} updated to ${newStatus}`);
        }
      }
    });

    // Change Event Delegation for Status Selects
    document.addEventListener('change', (e) => {
      const select = e.target.closest('select[data-action="change-status"]');
      if (select) {
        const id = select.getAttribute('data-id');
        const newStatus = select.value;
        const offer = this.offers.find(o => o.id === id);
        if (offer) {
          offer.status = newStatus;
          if (!Array.isArray(offer.auditTrail)) offer.auditTrail = [];
          offer.auditTrail.push({
            action: `STATUS_CHANGED_TO_${newStatus.toUpperCase()}`,
            timestamp: new Date().toISOString(),
            actor: 'Candidate',
            note: `Candidate marked offer status as ${newStatus}`
          });
          this.refreshDualCollisions();
          announceToSR(`Offer status updated to ${newStatus}`);
        }
      }
    });

    // Fraud Report Form Submission
    const reportForm = dom.get('form-report-fraud');
    if (reportForm) {
      reportForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const entity = dom.get('report-entity').value.trim();
        const email = dom.get('report-email').value.trim();
        const domain = dom.get('report-domain').value.trim();
        const reason = dom.get('report-reason').value;
        const title = dom.get('report-title').value.trim();
        const evidence = dom.get('report-evidence').value.trim();

        const newReport = createFraudReport({
          reportedEntity: entity,
          suspectEmail: email,
          claimedDomain: domain,
          reasonCode: reason,
          title,
          description: title,
          evidenceSnippet: evidence,
          reportedBy: `Candidate (${this.activeCandidateEmail})`
        });

        this.blacklist.unshift(newReport);
        this.closeAllModals();
        if (this.activeTab === 'blacklist') {
          this.renderBlacklistTab();
        }
        announceToSR(`Fraud report filed for ${entity}`);
      });
    }
  }

  showAuditTrailModal(offer) {
    const modalContent = dom.get('modal-audit-content');
    if (!modalContent) return;

    const listHtml = (offer.auditTrail || []).map(a => `
      <li class="audit-item">
        <span class="audit-action"><strong>${escapeHTML(a.action)}</strong> &bull; ${escapeHTML(a.actor)}</span>
        <span class="audit-time">${escapeHTML(new Date(a.timestamp).toLocaleString())}</span>
        <p class="audit-note">${escapeHTML(a.note)}</p>
      </li>
    `).join('');

    setSanitizedHTML(modalContent, `
      <div class="audit-header-info">
        <h4>Offer: ${escapeHTML(offer.company)} &bull; <code>${escapeHTML(offer.id)}</code></h4>
        <p class="text-muted">Role: ${escapeHTML(offer.roleTitle || offer.role)} | Candidate: ${escapeHTML(offer.candidateEmail)}</p>
      </div>
      <ul class="audit-trail-list">
        ${listHtml}
      </ul>
    `);

    this.openModal('modal-audit-trail');
  }

  async showAiAuditModal(offer) {
    const modalContent = dom.get('modal-ai-content');
    if (!modalContent) return;

    setSanitizedHTML(modalContent, `
      <div class="text-center p-4">
        <div class="spinner">⏳</div>
        <p>Running OfferTrust AI verification audit...</p>
      </div>
    `);

    this.openModal('modal-ai-audit');

    const offerText = `Company: ${offer.company}
Designation: ${offer.roleTitle || offer.role}
Candidate: ${offer.candidateEmail}
Total CTC: ${offer.totalCTC}
Fixed Base: ${offer.fixedSalary}
Variable Bonus: ${offer.variablePay}
Joining Date: ${offer.joiningDate}
CIN: ${offer.cin || 'UNREGISTERED'}
HR Contact: ${offer.hrEmail || 'hr@company.com'}
Notice Period: ${offer.noticeDays || 30} days
Service Agreement: ${offer.bondMonths || 0} months bond`;

    const aiResult = await analyzeOfferWithAI(offerText);
    renderAiAuditModalContent(aiResult, modalContent);
    announceToSR('AI audit complete.');
  }

  openModal(modalId) {
    this.closeAllModals();
    const modal = dom.get(modalId);
    if (!modal) return;

    modal.removeAttribute('hidden');
    this.activeModalCleanup = trapFocus(modal);
  }

  closeAllModals() {
    if (typeof this.activeModalCleanup === 'function') {
      this.activeModalCleanup();
      this.activeModalCleanup = null;
    }
    document.querySelectorAll('.modal-backdrop').forEach(m => {
      m.setAttribute('hidden', '');
    });
  }
}

// Boot OfferTrust on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new OfferTrustApp();
  app.init();
  window.__OFFER_TRUST_APP__ = app;
});
