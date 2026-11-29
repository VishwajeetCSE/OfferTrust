/**
 * OfferTrust — Offer Engine
 * Parsing, CTC Arithmetic Validation, Duplicate Detection, and Verification Logic
 * @module offer-engine
 */

import { computeOfferHash } from './security.js';
import { OFFER_STATUSES, VERIFICATION_STATUSES } from './constants.js';

/**
 * Validates CTC arithmetic consistency: Fixed + Variable === Total CTC
 * @param {number} fixed
 * @param {number} variable
 * @param {number} totalCTC
 * @param {number} [tolerance=100] Allows minor rounding deviations in rupees
 * @returns {{ isValid: boolean, expectedTotal: number, difference: number, message: string }}
 */
export function validateCTCArithmetic(fixed, variable, totalCTC, tolerance = 100) {
  const f = Math.max(0, Number(fixed) || 0);
  const v = Math.max(0, Number(variable) || 0);
  const expectedTotal = f + v;
  const actualTotal = Math.max(0, Number(totalCTC) || 0);
  const difference = Math.abs(expectedTotal - actualTotal);
  const isValid = difference <= tolerance;

  return {
    isValid,
    expectedTotal,
    difference,
    message: isValid
      ? `Arithmetic verified: Fixed (₹${f.toLocaleString('en-IN')}) + Variable (₹${v.toLocaleString('en-IN')}) = Total CTC (₹${actualTotal.toLocaleString('en-IN')})`
      : `Arithmetic mismatch: Fixed (₹${f.toLocaleString('en-IN')}) + Variable (₹${v.toLocaleString('en-IN')}) = ₹${expectedTotal.toLocaleString('en-IN')}, but Total CTC states ₹${actualTotal.toLocaleString('en-IN')} (Deviation: ₹${difference.toLocaleString('en-IN')})`
  };
}

/**
 * Duplicate Offer & Dual-Joining Collision Detector
 * Flags candidates holding multiple Accepted or Joined offers with overlapping joining dates within 45 days.
 * @param {Array<Object>} candidateOffers
 * @returns {Array<Object>} List of collision warnings
 */
export function detectDuplicateJoining(candidateOffers) {
  if (!Array.isArray(candidateOffers) || candidateOffers.length < 2) {
    return [];
  }

  const acceptedOffers = candidateOffers.filter(
    o => o.status === OFFER_STATUSES.ACCEPTED || o.status === OFFER_STATUSES.JOINED
  );
  const collisions = [];

  for (let i = 0; i < acceptedOffers.length; i++) {
    for (let j = i + 1; j < acceptedOffers.length; j++) {
      const o1 = acceptedOffers[i];
      const o2 = acceptedOffers[j];

      if (!o1.joiningDate || !o2.joiningDate) continue;

      const d1 = new Date(o1.joiningDate).getTime();
      const d2 = new Date(o2.joiningDate).getTime();

      if (isNaN(d1) || isNaN(d2)) continue;

      const diffDays = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);

      if (diffDays <= 45) {
        collisions.push({
          type: 'DUAL_ACCEPTANCE_COLLISION',
          severity: 'Critical',
          offer1Id: o1.id,
          offer2Id: o2.id,
          company1: o1.company,
          company2: o2.company,
          joiningDate1: o1.joiningDate,
          joiningDate2: o2.joiningDate,
          diffDays: Math.round(diffDays),
          message: `Candidate holds conflicting accepted offers at ${o1.company} (${o1.joiningDate}) and ${o2.company} (${o2.joiningDate}) within ${Math.round(diffDays)} days.`
        });
      }
    }
  }

  return collisions;
}

/**
 * Detects duplicate offer letter submissions across different candidate accounts
 * @param {Array<Object>} allOffers
 * @returns {Array<Object>}
 */
export function detectDuplicateSubmissions(allOffers) {
  if (!Array.isArray(allOffers) || allOffers.length < 2) return [];
  const seen = new Map();
  const duplicates = [];

  for (const offer of allOffers) {
    const key = [
      (offer.company || '').trim().toLowerCase(),
      (offer.role || '').trim().toLowerCase(),
      Math.round(Number(offer.totalCTC || 0)),
      (offer.joiningDate || '').trim()
    ].join('|');

    if (seen.has(key)) {
      const first = seen.get(key);
      if (first.candidateEmail?.toLowerCase() !== offer.candidateEmail?.toLowerCase()) {
        duplicates.push({
          type: 'DUPLICATE_SUBMISSION_ACROSS_ACCOUNTS',
          severity: 'High',
          offer1Id: first.id,
          offer2Id: offer.id,
          message: `Duplicate ${offer.company} offer letter (₹${(offer.totalCTC / 100000).toFixed(1)} LPA) submitted across multiple accounts (${first.candidateEmail} & ${offer.candidateEmail}).`
        });
      }
    } else {
      seen.set(key, offer);
    }
  }
  return duplicates;
}

/**
 * Parses raw text from offer letter uploads or pasted text (.txt, .json, OCR extracts)
 * @param {string} rawText
 * @returns {Object} Extracted structured offer fields
 */
export function parseRawOfferLetter(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { error: 'Empty or invalid offer text.' };
  }

  const clean = rawText.replace(/\r\n/g, '\n');

  // 1. Email extraction
  const emailMatch = clean.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const candidateEmail = emailMatch ? emailMatch[1].toLowerCase() : '';

  // 2. Company extraction
  let company = '';
  const companyMatch = clean.match(/(?:Company|Employer|Organization|At)\s*[:\-]\s*([^\n,]+)/i)
    || clean.match(/(?:Welcome to|Offer from)\s+([A-Za-z0-9\s&.,-]+?)(?:\n|!|\.)/i);
  if (companyMatch) {
    company = companyMatch[1].trim();
  } else {
    company = 'Verified Technology Partner';
  }

  // 3. Role extraction
  let role = 'sde-1';
  let roleTitle = 'Software Development Engineer - I';
  const roleMatch = clean.match(/(?:Designation|Role|Position|Title)\s*[:\-]\s*([^\n,]+)/i);
  if (roleMatch) {
    const rawRole = roleMatch[1].trim();
    roleTitle = rawRole;
    const lower = rawRole.toLowerCase();
    if (lower.includes('aiml') || lower.includes('machine learning') || /\bai\b/.test(lower)) role = 'aiml-engineer';
    else if (lower.includes('data') || lower.includes('analyst')) role = 'data-analyst';
    else if (lower.includes('product') || /\bpm\b/.test(lower)) role = 'product-manager';
    else if (lower.includes('devops') || lower.includes('cloud') || /\bsre\b/.test(lower)) role = 'devops-engineer';
    else if (lower.includes('sde 2') || lower.includes('sde-2') || lower.includes('sde ii') || lower.includes('senior')) role = 'sde-2';
    else role = 'sde-1';
  }

  // 4. Compensation extraction
  const extractAmount = (pattern) => {
    const match = clean.match(pattern);
    if (!match) return 0;
    const valStr = match[1].replace(/,/g, '').trim();
    let num = parseFloat(valStr);
    // If written as e.g. "18 LPA" or "18.5 Lacs", scale if num is in lakhs (< 1000)
    if (num < 1000 && (match[0].toLowerCase().includes('lpa') || match[0].toLowerCase().includes('lac') || match[0].toLowerCase().includes('lakh'))) {
      num = num * 100000;
    }
    return Math.round(num);
  };

  const ctc = extractAmount(/(?:Total\s*CTC|CTC|Cost to Company|Compensation)\s*[:\-₹\s]*([0-9.,]+)\s*(?:LPA|Lacs|Lakhs)?/i);
  const fixed = extractAmount(/(?:Fixed|Base|Gross|Basic)\s*(?:Salary|Pay)?\s*[:\-₹\s]*([0-9.,]+)\s*(?:LPA|Lacs|Lakhs)?/i);
  const variable = extractAmount(/(?:Variable|Performance|Bonus|Incentive)\s*(?:Pay|Bonus)?\s*[:\-₹\s]*([0-9.,]+)\s*(?:LPA|Lacs|Lakhs)?/i);

  // 5. Date extraction
  const dateMatch = clean.match(/(?:Joining Date|Date of Joining|Start Date|Commencing on)\s*[:\-]\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{4})/i);
  let joiningDate = '';
  if (dateMatch) {
    joiningDate = dateMatch[1];
  } else {
    // Default to 60 days from now
    const d = new Date();
    d.setDate(d.getDate() + 60);
    joiningDate = d.toISOString().split('T')[0];
  }

  // 6. CIN extraction
  const cinMatch = clean.match(/([LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6})/i);
  const cin = cinMatch ? cinMatch[1].toUpperCase() : '';

  // 7. Bond & Notice period check
  let noticeDays = 30;
  const noticeMatch = clean.match(/([0-9]+)\s*(?:days?|months?)\s*notice/i);
  if (noticeMatch) {
    const qty = parseInt(noticeMatch[1], 10);
    noticeDays = noticeMatch[0].includes('month') ? qty * 30 : qty;
  }

  let bondMonths = 0;
  const bondMatch = clean.match(/service\s*agreement|bond\s*of\s*([0-9]+)\s*months?|([0-9]+)\s*years?\s*bond/i);
  if (bondMatch) {
    if (bondMatch[1]) bondMonths = parseInt(bondMatch[1], 10);
    else if (bondMatch[2]) bondMonths = parseInt(bondMatch[2], 10) * 12;
  }

  const arithmetic = validateCTCArithmetic(fixed, variable, ctc);

  return {
    candidateEmail,
    company,
    role,
    roleTitle,
    totalCTC: ctc,
    fixedSalary: fixed,
    variablePay: variable,
    joiningDate,
    cin,
    noticeDays,
    bondMonths,
    arithmetic
  };
}

/**
 * Creates a verified offer object with cryptographic SHA-256 token
 * @param {Object} offerData
 * @returns {Promise<Object>}
 */
export async function createVerifiableOffer(offerData) {
  const ctc = Math.round(Number(offerData.totalCTC || offerData.ctc || 0));
  const fixed = Math.round(Number(offerData.fixedSalary || 0));
  const variable = Math.round(Number(offerData.variablePay || 0));
  const issueDate = offerData.issueDate || new Date().toISOString().split('T')[0];

  const payload = {
    company: offerData.company || 'Verified Employer',
    companyId: offerData.companyId || 'EMP-VERIFIED',
    companyDomain: offerData.companyDomain || (offerData.hrEmail ? offerData.hrEmail.split('@')[1] : 'enterprise.com'),
    cin: offerData.cin || 'U72900KA2023PTC123456',
    candidateName: offerData.candidateName || 'Candidate',
    candidateEmail: (offerData.candidateEmail || '').trim().toLowerCase(),
    role: offerData.role || 'sde-1',
    roleTitle: offerData.roleTitle || 'Software Development Engineer',
    totalCTC: ctc,
    fixedSalary: fixed,
    variablePay: variable,
    location: offerData.location || 'Bangalore / Remote',
    issueDate,
    expiryDate: offerData.expiryDate || '',
    joiningDate: offerData.joiningDate || '',
    status: offerData.status || OFFER_STATUSES.OFFERED,
    verificationStatus: offerData.verificationStatus || VERIFICATION_STATUSES.VERIFIED_GENUINE,
    consentMode: offerData.consentMode || 'TIERED',
    hrEmail: offerData.hrEmail || '',
    noticeDays: offerData.noticeDays || 30,
    bondMonths: offerData.bondMonths || 0,
    auditTrail: [
      {
        action: 'OFFER_ISSUED',
        timestamp: new Date().toISOString(),
        actor: `HR (${offerData.companyId || 'PORTAL'})`,
        note: 'Cryptographic SHA-256 offer token created'
      }
    ]
  };

  const hashId = await computeOfferHash(payload);
  payload.id = hashId;

  return payload;
}

/**
 * Verifies offer integrity against tamper attempts
 * @param {Object} offer
 * @returns {Promise<{ isValid: boolean, expectedHash: string, discrepancies: string[] }>}
 */
export async function verifyOfferIntegrity(offer) {
  const expectedHash = await computeOfferHash(offer);
  const isValid = offer.id === expectedHash;
  const discrepancies = [];

  if (!isValid) {
    discrepancies.push(`Token mismatch: Offer ID claims ${offer.id}, but cryptographic payload calculates to ${expectedHash}. Details may have been tampered with.`);
  }

  const arith = validateCTCArithmetic(offer.fixedSalary, offer.variablePay, offer.totalCTC);
  if (!arith.isValid) {
    discrepancies.push(arith.message);
  }

  return {
    isValid,
    expectedHash,
    discrepancies
  };
}
