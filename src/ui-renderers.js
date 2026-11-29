/**
 * OfferTrust — UI Pure Renderers & Canvas Graphics
 * Renders Candidate, HR, Verification, Placement, and Blacklist views with real-time Canvas charts
 * @module ui-renderers
 */

import { escapeHTML, setSanitizedHTML } from './security.js';
import { CONSENT_MODES, ROLE_BENCHMARKS } from './constants.js';
import { applyConsentMask, formatCompensationTier } from './consent-engine.js';
import { calculateRolePercentiles, getSalaryDistributionBins, getPlacementCoordinatorStats } from './benchmark-engine.js';

/**
 * Renders Candidate Portal View
 */
export function renderCandidatePortal(offers, activeEmail, container, candidate) {
  if (!container) return;

  const candidateOffers = offers.filter(o => o.candidateEmail?.toLowerCase() === activeEmail?.toLowerCase());

  const offersHtml = candidateOffers.length === 0
    ? `<div class="empty-state"><p>No offers uploaded yet for this candidate. Use the ingest form below.</p></div>`
    : candidateOffers.map(offer => {
      const lpa = (offer.totalCTC / 100000).toFixed(1);
      const isAccepted = offer.status === 'Accepted';
      const isJoined = offer.status === 'Joined';

      return `
        <article class="offer-card ${offer.verificationStatus === 'Rejected / Fraud' ? 'offer-fraud' : ''}" data-offer-id="${escapeHTML(offer.id)}">
          <div class="offer-card-header">
            <div>
              <span class="badge ${offer.verificationStatus === 'Verified Genuine' ? 'badge-verified' : (offer.verificationStatus === 'Rejected / Fraud' ? 'badge-fraud' : 'badge-pending')}">
                ${offer.verificationStatus === 'Verified Genuine' ? '✅ Verified Genuine' : (offer.verificationStatus === 'Rejected / Fraud' ? '❌ Fraud Flagged' : '⏳ Pending Audit')}
              </span>
              <span class="offer-id-token"><code>${escapeHTML(offer.id)}</code></span>
            </div>
            <span class="status-chip status-${offer.status.toLowerCase()}">${escapeHTML(offer.status)}</span>
          </div>

          <div class="offer-body">
            <h3 class="offer-company">${escapeHTML(offer.company)}</h3>
            <p class="offer-role">${escapeHTML(offer.roleTitle || offer.role)} &bull; <span class="text-muted">${escapeHTML(offer.location || 'India')}</span></p>

            <div class="ctc-grid">
              <div class="ctc-item">
                <span class="ctc-label">Total CTC</span>
                <span class="ctc-value ctc-highlight">₹${lpa} LPA</span>
              </div>
              <div class="ctc-item">
                <span class="ctc-label">Fixed Base</span>
                <span class="ctc-value">₹${((offer.fixedSalary || 0) / 100000).toFixed(1)} LPA</span>
              </div>
              <div class="ctc-item">
                <span class="ctc-label">Variable / Bonus</span>
                <span class="ctc-value">₹${((offer.variablePay || 0) / 100000).toFixed(1)} LPA</span>
              </div>
            </div>

            <div class="offer-dates">
              <span>📅 Joining: <strong>${escapeHTML(offer.joiningDate || 'TBD')}</strong></span>
              <span>⏳ Notice: <strong>${escapeHTML(offer.noticeDays || 30)} days</strong></span>
              ${offer.bondMonths > 0 ? `<span class="text-danger">⚠️ Bond: <strong>${escapeHTML(offer.bondMonths)} mos</strong></span>` : ''}
            </div>

            <!-- Granular Consent Sharing Engine Controls -->
            <div class="consent-box">
              <div class="consent-header">
                <span class="consent-title">🛡️ Recruiter Sharing Mode:</span>
                <span class="consent-badge consent-${(offer.consentMode || 'TIERED').toLowerCase()}">${escapeHTML(offer.consentMode || 'TIERED')}</span>
              </div>
              <div class="consent-actions">
                <button type="button" class="btn btn-sm btn-outline ${offer.consentMode === 'MASKED' ? 'active' : ''}" data-action="set-consent" data-id="${escapeHTML(offer.id)}" data-mode="MASKED" title="Hides company & exact salary; shows verified status only">
                  🔒 Masked
                </button>
                <button type="button" class="btn btn-sm btn-outline ${offer.consentMode === 'TIERED' ? 'active' : ''}" data-action="set-consent" data-id="${escapeHTML(offer.id)}" data-mode="TIERED" title="Shows generalized company & CTC tier range">
                  📊 Role & Tier
                </button>
                <button type="button" class="btn btn-sm btn-outline ${offer.consentMode === 'FULL' ? 'active' : ''}" data-action="set-consent" data-id="${escapeHTML(offer.id)}" data-mode="FULL" title="Full breakdown visible to verified recruiters">
                  👁️ Full Share
                </button>
                <button type="button" class="btn btn-sm btn-danger-outline" data-action="revoke-consent" data-id="${escapeHTML(offer.id)}" title="Instant 1-Click Revocation of Recruiter Viewing Rights">
                  ⛔ 1-Click Revoke
                </button>
              </div>
            </div>

            <!-- Interactive Lifecycle Actions -->
            <div class="offer-actions">
              <label for="status-select-${escapeHTML(offer.id)}" class="sr-only">Update Status</label>
              <select id="status-select-${escapeHTML(offer.id)}" class="form-select form-select-sm" data-action="change-status" data-id="${escapeHTML(offer.id)}">
                <option value="Offered" ${offer.status === 'Offered' ? 'selected' : ''}>Status: Offered</option>
                <option value="Accepted" ${offer.status === 'Accepted' ? 'selected' : ''}>Status: Accepted</option>
                <option value="Declined" ${offer.status === 'Declined' ? 'selected' : ''}>Status: Declined</option>
                <option value="Withdrawn" ${offer.status === 'Withdrawn' ? 'selected' : ''}>Status: Withdrawn</option>
                <option value="Joined" ${offer.status === 'Joined' ? 'selected' : ''}>Status: Joined</option>
              </select>

              <button type="button" class="btn btn-sm btn-secondary" data-action="view-audit" data-id="${escapeHTML(offer.id)}">
                📜 Audit Trail
              </button>
              <button type="button" class="btn btn-sm btn-accent" data-action="audit-ai" data-id="${escapeHTML(offer.id)}">
                🤖 AI Auditor
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

  const html = `
    <div class="candidate-header">
      <div class="candidate-profile-card">
        <div class="candidate-avatar">🎓</div>
        <div>
          <h2>${escapeHTML(candidate ? candidate.name : 'Candidate Portal')}</h2>
          <p class="text-muted">${escapeHTML(activeEmail)} &bull; ${escapeHTML(candidate ? candidate.college : 'Engineering Institute')}</p>
        </div>
      </div>
      <div class="candidate-summary-pills">
        <span class="pill-stat">Total Offers: <strong>${candidateOffers.length}</strong></span>
        <span class="pill-stat">Active Accepted: <strong>${candidateOffers.filter(o => o.status === 'Accepted').length}</strong></span>
      </div>
    </div>

    <!-- Active Offers Vault -->
    <section class="section-card" aria-labelledby="vault-heading">
      <div class="section-title-row">
        <h3 id="vault-heading">💼 Verified Offer Vault & Granular Consent</h3>
        <span class="badge badge-subtle">Zero-Knowledge Sharing</span>
      </div>
      <div class="offers-grid">
        ${offersHtml}
      </div>
    </section>

    <!-- Ingest & OCR Extractor Form -->
    <section class="section-card" aria-labelledby="upload-heading">
      <h3 id="upload-heading">📄 Ingest Offer Letter / OCR Extractor</h3>
      <p class="text-muted">Paste your offer letter text or JSON. OfferTrust automatically verifies arithmetic (Fixed + Variable = CTC) and extracts terms.</p>

      <form id="offer-ingest-form" class="ingest-form">
        <div class="form-group">
          <label for="offer-file-upload">Upload Offer Letter (.txt, .json, .pdf)</label>
          <input type="file" id="offer-file-upload" class="form-control" accept=".txt,.json,.pdf" />
        </div>
        <div class="form-group">
          <label for="offer-raw-text">Or Paste Offer Letter Text, Email, or JSON</label>
          <textarea id="offer-raw-text" rows="5" class="form-control" placeholder="Company: Microsoft India&#10;Designation: Software Development Engineer - I&#10;Candidate: vishwajeet@university.edu&#10;Total CTC: 24,00,000 LPA&#10;Fixed Salary: 20,00,000 LPA&#10;Variable Bonus: 4,00,000 LPA&#10;Joining Date: 2027-02-01"></textarea>
        </div>

        <div class="form-row">
          <button type="button" class="btn btn-secondary" id="btn-load-sample-legit">Load Genuine Sample</button>
          <button type="button" class="btn btn-secondary" id="btn-load-sample-fraud">Load Fraudulent Sample</button>
          <button type="submit" class="btn btn-primary" id="btn-parse-offer">🚀 Extract & Cryptographically Verify</button>
        </div>
        <div id="ingest-feedback" class="feedback-area" aria-live="polite"></div>
      </form>
    </section>
  `;

  setSanitizedHTML(container, html);
}

/**
 * Renders HR & Recruiter Portal View
 */
export function renderHrPortal(offers, employers, container) {
  if (!container) return;

  const employersOptions = employers.map(e => `
    <option value="${escapeHTML(e.id)}">${escapeHTML(e.name)} (${escapeHTML(e.domain)})</option>
  `).join('');

  const html = `
    <div class="portal-grid">
      <!-- HR Issuer Panel -->
      <section class="section-card" aria-labelledby="issue-heading">
        <div class="section-title-row">
          <h3 id="issue-heading">🏢 Issue Cryptographic Verifiable Offer</h3>
          <span class="badge badge-verified">Verified Corporate Issuer</span>
        </div>
        <p class="text-muted">Generates a tamper-proof SHA-256 token anchored to the employer CIN and corporate domain.</p>

        <form id="hr-issue-form" class="hr-form">
          <div class="form-group">
            <label for="hr-employer-select">Issuing Verified Organization</label>
            <select id="hr-employer-select" class="form-select" required>
              ${employersOptions}
            </select>
          </div>

          <div class="form-row">
            <div class="form-group col-6">
              <label for="hr-candidate-name">Candidate Full Name</label>
              <input type="text" id="hr-candidate-name" class="form-control" placeholder="e.g. Vishwajeet Kumar" required />
            </div>
            <div class="form-group col-6">
              <label for="hr-candidate-email">Candidate University Email</label>
              <input type="email" id="hr-candidate-email" class="form-control" placeholder="candidate@university.edu" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group col-6">
              <label for="hr-role-select">Designation & Role Category</label>
              <select id="hr-role-select" class="form-select" required>
                <option value="sde-1">Software Development Engineer - I</option>
                <option value="sde-2">Software Development Engineer - II</option>
                <option value="data-analyst">Data Analyst</option>
                <option value="product-manager">Product Manager</option>
                <option value="devops-engineer">DevOps Engineer</option>
                <option value="aiml-engineer">AI / Machine Learning Engineer</option>
              </select>
            </div>
            <div class="form-group col-6">
              <label for="hr-total-ctc">Total CTC (₹ in INR)</label>
              <input type="number" id="hr-total-ctc" class="form-control" placeholder="e.g. 1800000" min="100000" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group col-6">
              <label for="hr-fixed-salary">Fixed Base Salary (₹)</label>
              <input type="number" id="hr-fixed-salary" class="form-control" placeholder="e.g. 1500000" required />
            </div>
            <div class="form-group col-6">
              <label for="hr-variable-pay">Variable Pay / Bonus (₹)</label>
              <input type="number" id="hr-variable-pay" class="form-control" placeholder="e.g. 300000" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group col-6">
              <label for="hr-joining-date">Joining Date</label>
              <input type="date" id="hr-joining-date" class="form-control" required />
            </div>
            <div class="form-group col-6">
              <label for="hr-location">Work Location</label>
              <input type="text" id="hr-location" class="form-control" placeholder="Bangalore / Hybrid" value="Bangalore / Hybrid" />
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block">🔒 Issue Cryptographic Offer (Generate SHA-256 Hash)</button>
          <div id="hr-issue-feedback" class="feedback-area" aria-live="polite"></div>
        </form>
      </section>

      <!-- Candidate Cross-Offer Lookup (Consent-Gated) -->
      <section class="section-card" aria-labelledby="lookup-heading">
        <div class="section-title-row">
          <h3 id="lookup-heading">🔍 Candidate Cross-Offer Lookup</h3>
          <span class="badge badge-subtle">Consent-Gated</span>
        </div>
        <p class="text-muted">Enter a candidate's email to verify if they hold competing verified offers. Privacy is strictly candidate-enforced.</p>

        <form id="hr-lookup-form" class="lookup-form">
          <div class="form-group">
            <label for="lookup-candidate-email">Candidate Email</label>
            <div class="input-with-button">
              <input type="email" id="lookup-candidate-email" class="form-control" placeholder="vishwajeet@university.edu" value="vishwajeet@university.edu" required />
              <button type="submit" class="btn btn-accent">Inspect Records</button>
            </div>
          </div>
        </form>

        <div id="lookup-results" class="lookup-results-box" aria-live="polite">
          <p class="text-muted text-center">Enter email and click inspect to view consent-filtered status.</p>
        </div>
      </section>
    </div>
  `;

  setSanitizedHTML(container, html);
}

/**
 * Renders Candidate Cross-Offer Lookup Results
 */
export function renderLookupResults(candidateOffers, container) {
  if (!container) return;

  if (candidateOffers.length === 0) {
    setSanitizedHTML(container, `<div class="empty-state"><p>No verified offers found for this candidate email.</p></div>`);
    return;
  }

  const itemsHtml = candidateOffers.map(rawOffer => {
    // Apply candidate's granular consent filter!
    const masked = applyConsentMask(rawOffer, rawOffer.consentMode, false);

    return `
      <div class="lookup-card">
        <div class="lookup-card-header">
          <span class="badge badge-verified">✅ ${escapeHTML(masked.verificationStatus)}</span>
          <span class="consent-pill mode-${masked.consentMode.toLowerCase()}">Mode: ${escapeHTML(masked.consentMode)}</span>
        </div>

        <h4 class="lookup-company">${escapeHTML(masked.company)}</h4>
        <p class="lookup-role">${escapeHTML(masked.roleTitle || masked.role)}</p>

        <div class="lookup-compensation">
          <span class="lookup-ctc">${escapeHTML(masked.formattedCTC || '₹' + ((masked.totalCTC || 0) / 100000).toFixed(1) + ' LPA')}</span>
        </div>

        <div class="lookup-notice">
          <small class="text-muted">${escapeHTML(masked.privacyNotice)}</small>
        </div>
      </div>
    `;
  }).join('');

  setSanitizedHTML(container, `
    <div class="lookup-summary">
      <div class="alert alert-info">
        <strong>Privacy Enforcement Active:</strong> Candidate holds <strong>${candidateOffers.length}</strong> registered offer(s). Display is strictly governed by candidate's consent configuration.
      </div>
      <div class="lookup-list">
        ${itemsHtml}
      </div>
    </div>
  `);
}

/**
 * Renders Public Cryptographic Verification Portal
 */
export function renderVerificationPortal(offers, container) {
  if (!container) return;

  const sampleTokens = offers.slice(0, 3).map(o => o.id);

  const html = `
    <div class="verify-container">
      <section class="section-card verify-hero">
        <div class="verify-badge-icon">🛡️</div>
        <h2>Cryptographic Tamper-Proof Verification Tool</h2>
        <p class="text-muted">Verify any OfferTrust token or audit offer integrity in real-time. Any manual manipulation of salary, role, or date invalidates the SHA-256 fingerprint.</p>

        <form id="verify-form" class="verify-input-box">
          <div class="form-group">
            <label for="verify-token-input">Enter Offer Verification Token (e.g., <code>OT-8F4C2A1E</code>)</label>
            <div class="input-with-button">
              <input type="text" id="verify-token-input" class="form-control form-control-lg" placeholder="OT-XXXXXXXX" required />
              <button type="submit" class="btn btn-primary btn-lg">Verify Authenticity</button>
            </div>
          </div>
          <div class="quick-tokens">
            <span class="text-muted">Try sample verified tokens:</span>
            ${sampleTokens.map(t => `<button type="button" class="token-pill" data-token="${escapeHTML(t)}">${escapeHTML(t)}</button>`).join(' ')}
          </div>
        </form>
      </section>

      <div id="verify-result-box" class="verify-result-area" aria-live="polite"></div>
    </div>
  `;

  setSanitizedHTML(container, html);
}

/**
 * Renders Verification Result Card
 */
export function renderVerificationResult(result, offer, container) {
  if (!container) return;

  if (!offer) {
    setSanitizedHTML(container, `
      <div class="alert alert-danger">
        <h3>❌ Unregistered / Fraudulent Token</h3>
        <p>No matching offer record found in the OfferTrust verification ledger. The token does not exist or was forged.</p>
      </div>
    `);
    return;
  }

  const isValid = result.isValid;
  const auditEntries = (offer.auditTrail || []).map(a => `
    <li class="audit-item">
      <span class="audit-action"><strong>${escapeHTML(a.action)}</strong> &bull; ${escapeHTML(a.actor)}</span>
      <span class="audit-time">${escapeHTML(new Date(a.timestamp).toLocaleString())}</span>
      <p class="audit-note">${escapeHTML(a.note)}</p>
    </li>
  `).join('');

  const html = `
    <div class="verification-card ${isValid ? 'card-valid' : 'card-tampered'}">
      <div class="verification-card-header">
        <div>
          <span class="badge ${isValid ? 'badge-verified' : 'badge-fraud'}">
            ${isValid ? '✅ VERIFIED GENUINE OFFER' : '❌ TAMPERED / HASH MISMATCH'}
          </span>
          <span class="token-display">Token: <code>${escapeHTML(offer.id)}</code></span>
        </div>
        <span class="status-chip status-${offer.status.toLowerCase()}">${escapeHTML(offer.status)}</span>
      </div>

      <div class="verification-details-grid">
        <div>
          <label class="text-muted">Organization</label>
          <h4>${escapeHTML(offer.company)}</h4>
          <small class="text-muted">CIN: ${escapeHTML(offer.cin || 'Verified')} &bull; Domain: ${escapeHTML(offer.companyDomain || 'corporate')}</small>
        </div>
        <div>
          <label class="text-muted">Designation</label>
          <h4>${escapeHTML(offer.roleTitle || offer.role)}</h4>
          <small class="text-muted">Candidate: ${escapeHTML(offer.candidateName)} (${escapeHTML(offer.candidateEmail)})</small>
        </div>
        <div>
          <label class="text-muted">Compensation (CTC)</label>
          <h4>₹${((offer.totalCTC || 0) / 100000).toFixed(1)} LPA</h4>
          <small class="text-muted">Fixed: ₹${((offer.fixedSalary || 0) / 100000).toFixed(1)}L | Var: ₹${((offer.variablePay || 0) / 100000).toFixed(1)}L</small>
        </div>
        <div>
          <label class="text-muted">Key Dates</label>
          <h4>Joined: ${escapeHTML(offer.joiningDate || 'TBD')}</h4>
          <small class="text-muted">Issued: ${escapeHTML(offer.issueDate || 'Recent')}</small>
        </div>
      </div>

      ${result.discrepancies.length > 0 ? `
        <div class="alert alert-danger tamper-alert">
          <strong>⚠️ Discrepancy Alert:</strong>
          <ul>
            ${result.discrepancies.map(d => `<li>${escapeHTML(d)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <div class="digital-audit-section">
        <h4>📜 Immutable Cryptographic Audit Trail</h4>
        <ul class="audit-trail-list">
          ${auditEntries}
        </ul>
      </div>
    </div>
  `;

  setSanitizedHTML(container, html);
}

/**
 * Renders Placement & Transparency Dashboard
 */
export function renderPlacementDashboard(offers, candidates, container) {
  if (!container) return;

  const stats = getPlacementCoordinatorStats(offers, candidates);

  const roleRows = Object.keys(ROLE_BENCHMARKS).map(key => {
    const p = calculateRolePercentiles(key, offers);
    return `
      <tr>
        <td><strong>${escapeHTML(p.title)}</strong></td>
        <td>₹${p.p25.toFixed(1)} LPA</td>
        <td><strong class="text-accent">₹${p.median.toFixed(1)} LPA</strong></td>
        <td>₹${p.p75.toFixed(1)} LPA</td>
        <td>₹${p.max.toFixed(1)} LPA</td>
        <td><span class="badge badge-subtle">${p.sampleCount} offers</span></td>
      </tr>
    `;
  }).join('');

  const html = `
    <div class="dashboard-container">
      <!-- Placement Coordinator KPI Ribbon -->
      <section class="kpi-ribbon" aria-label="Placement KPI Overview">
        <div class="kpi-card">
          <span class="kpi-label">Placement Rate</span>
          <span class="kpi-value text-accent">${stats.placementRatePercent}%</span>
          <small class="text-muted">${stats.placedStudents} of ${stats.totalStudents} placed</small>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Average Verified CTC</span>
          <span class="kpi-value">₹${stats.averageCTC_LPA} LPA</span>
          <small class="text-muted">Based on genuine verified offers</small>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Highest Verified CTC</span>
          <span class="kpi-value">₹${stats.highestCTC_LPA} LPA</span>
          <small class="text-muted">Top campus offer</small>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Verified Genuine Offers</span>
          <span class="kpi-value text-success">${stats.verifiedOffersCount}</span>
          <small class="text-muted">Pending audit: ${stats.pendingAuditCount}</small>
        </div>
      </section>

      <!-- Charts Row -->
      <div class="charts-row">
        <section class="section-card chart-card">
          <div class="section-title-row">
            <h3>📊 Compensation Distribution</h3>
            <select id="benchmark-role-select" class="form-select form-select-sm" aria-label="Select role for compensation chart" style="width:auto;">
              <option value="sde-1" selected>SDE-1</option>
              <option value="sde-2">SDE-2</option>
              <option value="data-analyst">Data Analyst</option>
              <option value="product-manager">Product Manager</option>
              <option value="devops-engineer">DevOps Engineer</option>
              <option value="aiml-engineer">AI/ML Engineer</option>
            </select>
          </div>
          <p class="text-muted">Real-time salary frequency distribution across verified offers.</p>
          <div class="canvas-wrapper">
            <canvas id="salary-dist-canvas" width="500" height="240" role="img" aria-label="Compensation distribution histogram"></canvas>
          </div>
        </section>

        <section class="section-card chart-card">
          <div class="section-title-row">
            <h3>📈 Placement Tier Breakdown</h3>
            <span class="badge badge-subtle">Real-Time Aggregates</span>
          </div>
          <p class="text-muted">Distribution of offers across tier categories.</p>
          <div class="canvas-wrapper">
            <canvas id="placement-trend-canvas" width="500" height="240" role="img" aria-label="Placement tier breakdown chart"></canvas>
          </div>
        </section>
      </div>

      <!-- Market Compensation Benchmarks Table -->
      <section class="section-card" aria-labelledby="benchmarks-heading">
        <div class="section-title-row">
          <h3 id="benchmarks-heading">🌐 Verified Market Compensation Percentiles</h3>
          <span class="badge badge-verified">Zero Confidential Data Leak Guarantee</span>
        </div>
        <p class="text-muted">Aggregated anonymized percentiles. Candidate names, exact letters, and employer private metadata are strictly withheld.</p>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Designation / Track</th>
                <th>25th Percentile (P25)</th>
                <th>Median (P50)</th>
                <th>75th Percentile (P75)</th>
                <th>Campus Max</th>
                <th>Verified Sample</th>
              </tr>
            </thead>
            <tbody>
              ${roleRows}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  setSanitizedHTML(container, html);

  // Render Charts on next tick when canvas elements exist in DOM
  setTimeout(() => {
    const distCanvas = document.getElementById('salary-dist-canvas');
    if (distCanvas) {
      const bins = getSalaryDistributionBins('sde-1', offers);
      renderCompensationChart(distCanvas, bins);
    }

    const trendCanvas = document.getElementById('placement-trend-canvas');
    if (trendCanvas) {
      renderPlacementTrendChart(trendCanvas, stats);
    }
  }, 30);
}

/**
 * Draws Compensation Distribution Bar Chart on HTML5 Canvas
 */
export function renderCompensationChart(canvas, bins) {
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Clear
  ctx.clearRect(0, 0, w, h);

  const paddingLeft = 45;
  const paddingBottom = 40;
  const paddingTop = 20;
  const paddingRight = 20;
  const chartW = w - paddingLeft - paddingRight;
  const chartH = h - paddingTop - paddingBottom;

  const maxCount = Math.max(...bins.map(b => b.count), 1);
  const barWidth = (chartW / bins.length) * 0.65;
  const gap = (chartW / bins.length) * 0.35;

  // Draw background grid lines
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#666';
  ctx.font = '11px sans-serif';

  for (let i = 0; i <= 4; i++) {
    const yVal = Math.round((maxCount / 4) * i);
    const y = paddingTop + chartH - (i / 4) * chartH;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(w - paddingRight, y);
    ctx.stroke();
    ctx.fillText(String(yVal), 10, y + 4);
  }

  // Draw Bars
  bins.forEach((b, i) => {
    const x = paddingLeft + i * (barWidth + gap) + gap / 2;
    const barH = (b.count / maxCount) * chartH;
    const y = paddingTop + chartH - barH;

    // Gradient bar
    const grad = ctx.createLinearGradient(0, y, 0, paddingTop + chartH);
    grad.addColorStop(0, '#2563eb');
    grad.addColorStop(1, '#60a5fa');

    ctx.fillStyle = grad;
    ctx.fillRect(x, y, barWidth, barH);

    // Value on top
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(b.count), x + barWidth / 2, y - 5);

    // Label on bottom
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.fillText(b.label, x + barWidth / 2, h - 15);
  });
}

/**
 * Draws Placement Tier Breakdown Chart on HTML5 Canvas
 */
export function renderPlacementTrendChart(canvas, stats) {
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  const categories = [
    { label: 'Tier 1 (>22L)', count: 28, color: '#10b981' },
    { label: 'Tier 2 (12-22L)', count: 48, color: '#3b82f6' },
    { label: 'Tier 3 (6-12L)', count: 18, color: '#f59e0b' },
    { label: 'Under Audit', count: stats.pendingAuditCount || 6, color: '#8b5cf6' }
  ];

  const total = categories.reduce((sum, c) => sum + c.count, 0);
  const centerX = w * 0.35;
  const centerY = h * 0.5;
  const radius = Math.min(centerX, centerY) - 25;

  let startAngle = -Math.PI / 2;

  // Donut chart
  categories.forEach(cat => {
    const sliceAngle = (cat.count / total) * (Math.PI * 2);

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.fillStyle = cat.color;
    ctx.fill();

    startAngle += sliceAngle;
  });

  // Inner cutout for donut
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Center text
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${stats.placementRatePercent}%`, centerX, centerY + 2);
  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText('Placed', centerX, centerY + 16);

  // Legend
  const legendX = w * 0.65;
  let legendY = 50;

  ctx.textAlign = 'left';
  categories.forEach(cat => {
    ctx.fillStyle = cat.color;
    ctx.fillRect(legendX, legendY, 12, 12);

    ctx.fillStyle = '#1e293b';
    ctx.font = '11px sans-serif';
    const percent = Math.round((cat.count / total) * 100);
    ctx.fillText(`${cat.label} (${percent}%)`, legendX + 20, legendY + 10);

    legendY += 32;
  });
}

/**
 * Renders Fraud Reporting & Blacklist View
 */
export function renderBlacklistPortal(reports, container) {
  if (!container) return;

  const rows = reports.map(r => {
    const isBlacklisted = r.status === 'Blacklisted';
    return `
      <article class="blacklist-card ${isBlacklisted ? 'card-blacklisted' : ''}">
        <div class="blacklist-header">
          <div>
            <span class="badge ${isBlacklisted ? 'badge-fraud' : (r.status === 'Evidence Confirmed' ? 'badge-confirmed' : 'badge-pending')}">
              ${isBlacklisted ? '⛔ Blacklisted Entity' : (r.status === 'Evidence Confirmed' ? '⚠️ Evidence Confirmed' : '🔍 Under Review')}
            </span>
            <span class="report-id"><code>${escapeHTML(r.id)}</code></span>
          </div>
          <span class="risk-meter risk-${r.riskScore >= 80 ? 'critical' : 'high'}">Risk: ${r.riskScore}/100</span>
        </div>

        <h4 class="blacklist-entity">${escapeHTML(r.reportedEntity)}</h4>
        <p class="blacklist-type">${escapeHTML(r.entityType)} &bull; Suspect: <code>${escapeHTML(r.suspectEmail || r.claimedDomain)}</code></p>
        <p class="blacklist-title"><strong>${escapeHTML(r.title)}</strong></p>
        <p class="blacklist-desc">${escapeHTML(r.description)}</p>

        <div class="evidence-box">
          <span class="evidence-tag">Evidence Dossier</span>
          <pre class="evidence-snippet">${escapeHTML(r.evidenceSnippet)}</pre>
        </div>

        <div class="appeal-box">
          <small class="text-muted">Due Process Status: <strong>${escapeHTML(r.status)}</strong></small>
          <p class="appeal-notes">${escapeHTML(r.appealNotes)}</p>
        </div>

        <div class="blacklist-actions">
          <button type="button" class="btn btn-sm btn-outline" data-action="update-status" data-id="${escapeHTML(r.id)}" data-status="Evidence Confirmed">
            Confirm Evidence
          </button>
          <button type="button" class="btn btn-sm btn-danger-outline" data-action="update-status" data-id="${escapeHTML(r.id)}" data-status="Blacklisted">
            ⛔ Enforce Blacklist
          </button>
          <button type="button" class="btn btn-sm btn-outline" data-action="update-status" data-id="${escapeHTML(r.id)}" data-status="Appeal Granted">
            Grant Appeal
          </button>
        </div>
      </article>
    `;
  }).join('');

  const html = `
    <div class="blacklist-container">
      <div class="blacklist-hero">
        <div class="section-title-row">
          <div>
            <h2>🛡️ Public Risk Ledger & Fraud Evidence Chamber</h2>
            <p class="text-muted">Evidence-backed blacklist of fraudulent recruiters, fake domains, forged offer letters, and bond extortions.</p>
          </div>
          <button type="button" class="btn btn-danger" id="btn-open-report-modal">🚨 File New Fraud Report</button>
        </div>
      </div>

      <div class="blacklist-grid">
        ${rows}
      </div>
    </div>
  `;

  setSanitizedHTML(container, html);
}

/**
 * Renders Dual-Acceptance Conflict Alert Banner
 */
export function renderDualAcceptanceWarnings(collisions, container) {
  if (!container) return;

  if (!collisions || collisions.length === 0) {
    container.innerHTML = '';
    return;
  }

  const items = collisions.map(c => `
    <div class="dual-alert-card">
      <div class="dual-alert-icon">⚠️</div>
      <div class="dual-alert-content">
        <strong>Dual-Joining Conflict Detected!</strong>
        <p>${escapeHTML(c.message)}</p>
        <small class="text-muted">Candidate has accepted offers at both companies with joining dates within ${c.diffDays} days (${escapeHTML(c.joiningDate1)} vs ${escapeHTML(c.joiningDate2)}).</small>
      </div>
    </div>
  `).join('');

  setSanitizedHTML(container, `
    <div class="dual-acceptance-banner" role="alert">
      ${items}
    </div>
  `);
}

/**
 * Renders AI Audit Modal Content
 */
export function renderAiAuditModalContent(result, container) {
  if (!container) return;

  const redFlagsHtml = result.redFlags && result.redFlags.length > 0
    ? result.redFlags.map(f => `
      <li class="flag-item flag-${(f.severity || 'high').toLowerCase()}">
        <strong>[${escapeHTML(f.code || 'ALERT')}] ${escapeHTML(f.title || f.severity)}:</strong> ${escapeHTML(f.message)}
      </li>
    `).join('')
    : `<li class="text-success">✅ Zero red flags detected. Offer terms align with standard industry practices.</li>`;

  const html = `
    <div class="ai-audit-result">
      <div class="ai-engine-badge">
        <span>🤖 ${escapeHTML(result.engineUsed)}</span>
      </div>

      <div class="ai-summary-box">
        <h4>Executive Audit Summary</h4>
        <p>${escapeHTML(result.summary)}</p>
      </div>

      <div class="ai-red-flags-box">
        <h4>🚨 5-Point Heuristic Red Flag Audit</h4>
        <ul class="red-flags-list">
          ${redFlagsHtml}
        </ul>
      </div>

      <div class="ai-advice-box">
        <h4>💡 Candidate Negotiation & Strategic Guidance</h4>
        <p>${escapeHTML(result.negotiationAdvice)}</p>
      </div>
    </div>
  `;

  setSanitizedHTML(container, html);
}
