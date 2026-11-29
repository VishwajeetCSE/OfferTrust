/**
 * OfferTrust — AI Fraud Detector & Evidence Blacklist Engine
 * 5-point Red Flag Heuristics and Due-Process Blacklist Review Queue
 * @module fraud-engine
 */

import { ROLE_BENCHMARKS, BLACKLIST_STATUSES, VERIFIED_EMPLOYERS } from './constants.js';

// Free / disposable webmail domains forbidden for corporate HR issuance
const FREE_MAIL_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com',
  'icloud.com', 'proton.me', 'rediffmail.com', 'zoho.com'
]);

/**
 * Analyzes offer letter parameters against 5 core fraud heuristics
 * @param {Object} offer
 * @returns {{ isSuspicious: boolean, riskScore: number, severity: string, flags: Array<Object> }}
 */
export function auditOfferForFraud(offer) {
  if (!offer) {
    return { isSuspicious: false, riskScore: 0, severity: 'Low', flags: [] };
  }

  const flags = [];

  // 1. Arithmetic Inconsistency Check
  const fixed = Number(offer.fixedSalary || 0);
  const variable = Number(offer.variablePay || 0);
  const totalCTC = Number(offer.totalCTC || 0);
  const calculatedCTC = fixed + variable;

  if (totalCTC > 0 && (fixed > 0 || variable > 0)) {
    if (Math.abs(calculatedCTC - totalCTC) > 100) {
      flags.push({
        code: 'ARITHMETIC_INCONSISTENCY',
        severity: 'Critical',
        title: 'CTC Breakdown Mismatch',
        message: `Fixed (₹${fixed.toLocaleString('en-IN')}) + Variable (₹${variable.toLocaleString('en-IN')}) = ₹${calculatedCTC.toLocaleString('en-IN')}, which does not match Total CTC (₹${totalCTC.toLocaleString('en-IN')}).`
      });
    }
  }

  // 2. Domain & Email Authenticity Check
  const hrEmail = (offer.hrEmail || '').trim().toLowerCase();
  const companyDomain = (offer.companyDomain || '').trim().toLowerCase();

  if (hrEmail) {
    const emailDomain = hrEmail.split('@')[1] || '';
    if (FREE_MAIL_DOMAINS.has(emailDomain)) {
      flags.push({
        code: 'SUSPICIOUS_FREE_WEBMAIL',
        severity: 'High',
        title: 'Unverified Public Webmail Sender',
        message: `HR contact (${hrEmail}) uses a free public email provider instead of an official corporate domain.`
      });
    } else if (companyDomain && emailDomain && !emailDomain.endsWith(companyDomain)) {
      flags.push({
        code: 'DOMAIN_MISMATCH',
        severity: 'High',
        title: 'HR Domain Spoofing Mismatch',
        message: `HR email domain (@${emailDomain}) does not match the company's official corporate domain (@${companyDomain}).`
      });
    }
  }

  // 3. Compensation Statistical Outlier Alert (> 300% of 75th percentile)
  const roleKey = (offer.role || '').toLowerCase();
  const benchmark = ROLE_BENCHMARKS[roleKey];
  if (benchmark && totalCTC > 0) {
    const ctcLPA = totalCTC / 100000;
    if (ctcLPA > benchmark.p75 * 3) {
      flags.push({
        code: 'STATISTICAL_OUTLIER',
        severity: 'High',
        title: 'Extreme Salary Outlier',
        message: `Offered salary (₹${ctcLPA.toFixed(1)} LPA) is >300% above market 75th percentile (₹${benchmark.p75} LPA) for ${benchmark.title}. High probability of fraud or bait offer.`
      });
    }
  }

  // 4. Predatory Bond or Notice Period Terms
  const noticeDays = Number(offer.noticeDays || 0);
  const bondMonths = Number(offer.bondMonths || 0);

  if (bondMonths > 0) {
    flags.push({
      code: 'PREDATORY_BOND_CLAUSE',
      severity: 'Medium',
      title: 'Mandatory Service Bond',
      message: `Offer imposes a ${bondMonths}-month service bond. Section 27 of Indian Contract Act strictly prohibits unlawful restraint of trade.`
    });
  }

  if (noticeDays > 90) {
    flags.push({
      code: 'EXCESSIVE_NOTICE_PERIOD',
      severity: 'Medium',
      title: 'Excessive Notice Period',
      message: `Notice period of ${noticeDays} days exceeds industry standard (30-60 days) and restricts candidate mobility.`
    });
  }

  // 5. Corporate Registration Identifier Verification (CIN / ROC Check)
  const cin = (offer.cin || '').trim().toUpperCase();
  const cinRegex = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

  if (!cin || cin === 'UNREGISTERED' || cin.includes('FAKE')) {
    flags.push({
      code: 'MISSING_OR_UNREGISTERED_CIN',
      severity: 'High',
      title: 'Missing Corporate CIN Identifier',
      message: 'Employer lacks a valid Ministry of Corporate Affairs 21-digit Corporate Identity Number (CIN).'
    });
  } else if (!cinRegex.test(cin)) {
    flags.push({
      code: 'INVALID_CIN_FORMAT',
      severity: 'Medium',
      title: 'Non-Conforming CIN Format',
      message: `Claimed CIN "${cin}" does not conform to the Ministry of Corporate Affairs standard 21-character format.`
    });
  }

  // Calculate composite risk score (0 to 100)
  let riskScore = 0;
  for (const f of flags) {
    if (f.severity === 'Critical') riskScore += 40;
    else if (f.severity === 'High') riskScore += 25;
    else if (f.severity === 'Medium') riskScore += 15;
  }
  riskScore = Math.min(100, riskScore);

  let severity = 'Low';
  if (riskScore >= 70) severity = 'Critical';
  else if (riskScore >= 40) severity = 'High';
  else if (riskScore >= 20) severity = 'Medium';

  return {
    isSuspicious: flags.length > 0,
    riskScore,
    severity,
    flags
  };
}

/**
 * Creates a formal fraud evidence report
 * @param {Object} reportData
 * @returns {Object}
 */
export function createFraudReport(reportData) {
  const id = 'REP-' + Math.floor(100 + Math.random() * 900);
  return {
    id,
    reportedEntity: reportData.reportedEntity || 'Unknown Entity',
    entityType: reportData.entityType || 'Company / Recruiter',
    suspectEmail: reportData.suspectEmail || '',
    claimedDomain: reportData.claimedDomain || '',
    reasonCode: reportData.reasonCode || 'FORGED_OFFER',
    title: reportData.title || 'Suspicious Recruitment Activity',
    description: reportData.description || '',
    evidenceSnippet: reportData.evidenceSnippet || '',
    reportedBy: reportData.reportedBy || 'Anonymous Stakeholder',
    reportedDate: new Date().toISOString().split('T')[0],
    status: BLACKLIST_STATUSES.UNDER_REVIEW,
    riskScore: reportData.riskScore || 80,
    appealNotes: 'Case initialized in due-process verification queue.'
  };
}

/**
 * Updates status of a fraud case (e.g. Under Review -> Evidence Confirmed -> Blacklisted or Appeal Granted)
 * @param {Object} report
 * @param {string} newStatus
 * @param {string} notes
 * @returns {Object}
 */
export function updateReportStatus(report, newStatus, notes = '') {
  if (!report) return report;
  report.status = newStatus;
  if (notes) {
    report.appealNotes = notes;
  }
  return report;
}
