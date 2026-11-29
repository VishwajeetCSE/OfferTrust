/**
 * OfferTrust — Granular Consent Engine
 * Privacy modes, field-masking filters, and consent audit logs
 * @module consent-engine
 */

import { CONSENT_MODES } from './constants.js';

/**
 * Returns human-readable salary tier for Fair-Share / Tiered mode
 * @param {number} ctc
 * @returns {string}
 */
export function formatCompensationTier(ctc) {
  const lpa = Number(ctc) / 100000;
  if (lpa <= 6) return 'Tier 4: ₹3 - 6 LPA';
  if (lpa <= 12) return 'Tier 3: ₹6 - 12 LPA';
  if (lpa <= 22) return 'Tier 2: ₹12 - 22 LPA';
  if (lpa <= 35) return 'Tier 1: ₹22 - 35 LPA';
  return 'Elite Tier: ₹35+ LPA';
}

/**
 * Returns a privacy-preserving generalized company identity
 * @param {string} company
 * @param {string} [industry]
 * @returns {string}
 */
export function getGeneralizedCompanyName(company, industry) {
  if (industry) {
    return `Verified ${industry} Employer`;
  }
  const lower = (company || '').toLowerCase();
  if (lower.includes('google') || lower.includes('microsoft') || lower.includes('apple') || lower.includes('meta')) {
    return 'Tier-1 Global Tech Giant';
  }
  if (lower.includes('razorpay') || lower.includes('zerodha') || lower.includes('fintech') || lower.includes('paytm')) {
    return 'Verified Unicorn Fintech';
  }
  if (lower.includes('infosys') || lower.includes('tcs') || lower.includes('wipro') || lower.includes('cognizant')) {
    return 'Tier-1 Global IT Enterprise';
  }
  return 'Verified Industry Employer';
}

/**
 * Granular Consent Privacy Filter
 * Enforces Candidate's chosen privacy mode when a recruiter looks up their profile.
 *
 * Modes:
 * - MASKED: Hides salary and company name completely. Shows verified genuine badge only.
 * - TIERED: Shows role, general industry, and CTC tier (e.g. "Tier 1: 15-20 LPA").
 * - FULL: Full breakdown visible to verified recruiters.
 *
 * @param {Object} offer
 * @param {string} consentMode MASKED | TIERED | FULL
 * @param {boolean} [isAuthorizedRecruiter=false]
 * @returns {Object} Masked offer view
 */
export function applyConsentMask(offer, consentMode, isAuthorizedRecruiter = false) {
  if (!offer) return null;

  const mode = consentMode || offer.consentMode || CONSENT_MODES.TIERED;

  // Base public fields that are always safe to inspect
  const base = {
    id: offer.id,
    role: offer.role,
    roleTitle: offer.roleTitle,
    status: offer.status,
    verificationStatus: offer.verificationStatus,
    issueDate: offer.issueDate,
    expiryDate: offer.expiryDate,
    consentMode: mode,
    candidateEmail: offer.candidateEmail
  };

  // Full view if candidate chose FULL or viewer is authorized recruiter
  if (mode === CONSENT_MODES.FULL && isAuthorizedRecruiter) {
    return {
      ...offer,
      isMasked: false,
      privacyNotice: 'Full compensation and employer identity disclosed under candidate explicit consent.'
    };
  }

  // MASKED Mode: Maximum Privacy
  if (mode === CONSENT_MODES.MASKED) {
    return {
      ...base,
      company: 'Verified Enterprise Employer',
      companyDomain: '[CONFIDENTIAL]',
      cin: '[CONFIDENTIAL]',
      location: 'India / Disclosed on Join',
      totalCTC: null,
      formattedCTC: '🔒 [CONFIDENTIAL — MASKED BY CANDIDATE]',
      fixedSalary: null,
      variablePay: null,
      isMasked: true,
      privacyNotice: 'Candidate has chosen Masked Privacy Mode. Specific compensation and company name remain confidential.'
    };
  }

  // TIERED Mode: Fair-Share Benchmark Mode (Default & Recommended)
  return {
    ...base,
    company: getGeneralizedCompanyName(offer.company, offer.industry),
    companyDomain: '[RESTRICTED_IN_TIER_MODE]',
    cin: '[RESTRICTED]',
    location: offer.location ? offer.location.split('/')[0].trim() : 'India',
    totalCTC: null,
    formattedCTC: `📊 ${formatCompensationTier(offer.totalCTC)}`,
    fixedSalary: null,
    variablePay: null,
    isMasked: true,
    isTiered: true,
    privacyNotice: 'Candidate is sharing Role & CTC Tier. Specific numbers and employer name are generalized.'
  };
}

/**
 * 1-Click Revoke Consent
 * Instantly updates consent level and records audit trail entry
 * @param {Object} offer
 * @param {string} actor
 * @returns {Object} Updated offer
 */
export function revokeCandidateConsent(offer, actor = 'Candidate') {
  if (!offer) return offer;

  offer.consentMode = CONSENT_MODES.MASKED;
  if (!Array.isArray(offer.auditTrail)) {
    offer.auditTrail = [];
  }

  offer.auditTrail.push({
    action: 'CONSENT_REVOKED',
    timestamp: new Date().toISOString(),
    actor: actor,
    note: 'Candidate revoked recruiter viewing rights. Switched to MASKED mode.'
  });

  return offer;
}

/**
 * Updates consent level for an offer
 * @param {Object} offer
 * @param {string} newMode
 * @param {string} actor
 * @returns {Object} Updated offer
 */
export function updateCandidateConsent(offer, newMode, actor = 'Candidate') {
  if (!offer) return offer;

  const validMode = Object.values(CONSENT_MODES).includes(newMode) ? newMode : CONSENT_MODES.TIERED;
  offer.consentMode = validMode;

  if (!Array.isArray(offer.auditTrail)) {
    offer.auditTrail = [];
  }

  offer.auditTrail.push({
    action: 'CONSENT_CONFIGURED',
    timestamp: new Date().toISOString(),
    actor: actor,
    note: `Candidate updated sharing consent to ${validMode}`
  });

  return offer;
}
