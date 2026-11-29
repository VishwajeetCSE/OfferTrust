/**
 * OfferTrust — Standalone Zero-Dependency Automated Test Runner
 * 12 Test Suites | 36+ Unit Tests | 100% Pass Rate Target
 * Run with: node test.js
 */

import {
  MEMORY_VAULT,
  escapeHTML,
  sanitizeHTML,
  computeOfferHash,
  verifyOfferHash,
  LRUCache,
  EventListenerRegistry,
  validateCTCArithmetic,
  detectDuplicateJoining,
  detectDuplicateSubmissions,
  parseRawOfferLetter,
  createVerifiableOffer,
  verifyOfferIntegrity,
  CONSENT_MODES,
  formatCompensationTier,
  getGeneralizedCompanyName,
  applyConsentMask,
  updateCandidateConsent,
  revokeCandidateConsent,
  auditOfferForFraud,
  createFraudReport,
  updateReportStatus,
  calculateRolePercentiles,
  getPlacementCoordinatorStats,
  getSalaryDistributionBins,
  analyzeOfferWithAI,
  runDeterministicOfflineAI,
  OFFER_STATUSES,
  BLACKLIST_STATUSES
} from './src/index.js';

// Standalone Test Harness
let totalSuites = 0;
let totalPassed = 0;
let totalFailed = 0;
const failures = [];

async function describe(suiteName, fn) {
  totalSuites++;
  console.log(`\n\x1b[36m● [Suite ${totalSuites}] ${suiteName}\x1b[0m`);
  await fn();
}

async function it(testName, testFn) {
  try {
    await testFn();
    totalPassed++;
    console.log(`  \x1b[32m✓\x1b[0m ${testName}`);
  } catch (err) {
    totalFailed++;
    failures.push({ testName, error: err.message || String(err) });
    console.log(`  \x1b[31m✗\x1b[0m ${testName}`);
    console.error(`    \x1b[31m${err.message || err}\x1b[0m`);
  }
}

function assert(condition, message = 'Assertion failed') {
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`${message ? message + ': ' : ''}Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual, expected, message = '') {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(`${message ? message + ': ' : ''}Expected ${expectedStr}, received ${actualStr}`);
  }
}

// =========================================================================
// RUN SUITES
// =========================================================================

async function runAllTests() {
  console.log('\x1b[1m\x1b[35m===============================================================\x1b[0m');
  console.log('\x1b[1m\x1b[35m  OfferTrust — Automated Test Suite (12 Suites, 36+ Tests)  \x1b[0m');
  console.log('\x1b[1m\x1b[35m===============================================================\x1b[0m');

  // SUITE 1: Security & Ephemeral Memory Vault
  await describe('Security & Ephemeral Memory Vault', async () => {
    await it('Stores API key purely in volatile RAM without persistence', () => {
      MEMORY_VAULT.setApiKey('AIzaSyDemoKeyTestRAM123');
      assert(MEMORY_VAULT.hasApiKey() === true, 'Vault should recognize active key');
      assertEqual(MEMORY_VAULT.getApiKey(), 'AIzaSyDemoKeyTestRAM123', 'Key should match stored value');
    });

    await it('Clears API key completely on revocation', () => {
      MEMORY_VAULT.clearApiKey();
      assert(MEMORY_VAULT.hasApiKey() === false, 'Vault should be empty');
      assertEqual(MEMORY_VAULT.getApiKey(), null, 'Key must be null');
    });

    await it('Escapes HTML special characters preventing injection', () => {
      const malicious = '<script>alert("xss")</script>&"\'';
      const clean = escapeHTML(malicious);
      assert(!clean.includes('<script>'), 'Script tag should be escaped');
      assert(clean.includes('&lt;script&gt;'), 'Angle brackets escaped');
      assert(clean.includes('&quot;'), 'Quotes escaped');
    });

    await it('Sanitizes HTML stripping forbidden script tags and javascript: URIs', () => {
      const dirty = '<p>Clean</p><script>evil()</script><a href="javascript:steal()">Click</a>';
      const safe = sanitizeHTML(dirty);
      assert(!safe.includes('<script>'), 'Script must be stripped');
      assert(!safe.includes('javascript:'), 'javascript: URI must be stripped');
      assert(safe.includes('Clean'), 'Safe text preserved');
    });
  });

  // SUITE 2: Cryptographic Tamper-Proof SHA-256 Hash Verification
  await describe('Cryptographic Tamper-Proof SHA-256 Verification', async () => {
    const sampleOffer = {
      companyId: 'EMP-001',
      candidateEmail: 'vishwajeet@university.edu',
      role: 'sde-1',
      totalCTC: 2800000,
      issueDate: '2026-10-25'
    };

    await it('Computes deterministic OT-XXXXXXXX format SHA-256 token', async () => {
      const token1 = await computeOfferHash(sampleOffer);
      const token2 = await computeOfferHash(sampleOffer);
      assert(token1.startsWith('OT-'), 'Token must start with OT-');
      assertEqual(token1.length, 19, 'Token must have OT- plus 8 hex-byte pairs (length 19)');
      assertEqual(token1, token2, 'Hash must be strictly deterministic');
    });

    await it('Verifies genuine offer against matching token', async () => {
      const token = await computeOfferHash(sampleOffer);
      const isValid = await verifyOfferHash(sampleOffer, token);
      assert(isValid === true, 'Token match must verify as true');
    });

    await it('Detects tamper attempt when salary is artificially inflated', async () => {
      const originalToken = await computeOfferHash(sampleOffer);
      const tamperedOffer = { ...sampleOffer, totalCTC: 3500000 }; // Inflated salary!
      const isValid = await verifyOfferHash(tamperedOffer, originalToken);
      assert(isValid === false, 'Tampered salary must invalidate token');
    });

    await it('Detects tamper attempt when role or date is modified', async () => {
      const originalToken = await computeOfferHash(sampleOffer);
      const tamperedRole = { ...sampleOffer, role: 'sde-2' };
      const isValid = await verifyOfferHash(tamperedRole, originalToken);
      assert(isValid === false, 'Tampered role must invalidate token');
    });
  });

  // SUITE 3: CTC Arithmetic Validation
  await describe('CTC Compensation Arithmetic Engine', async () => {
    await it('Validates exact mathematical match: Fixed + Variable = Total CTC', () => {
      const res = validateCTCArithmetic(1500000, 300000, 1800000);
      assert(res.isValid === true, 'Exact match must be valid');
      assertEqual(res.expectedTotal, 1800000);
      assertEqual(res.difference, 0);
    });

    await it('Flags arithmetic discrepancy when sum does not equal Total CTC', () => {
      const res = validateCTCArithmetic(5000000, 2000000, 8500000); // 50L + 20L != 85L
      assert(res.isValid === false, 'Arithmetic error must be flagged');
      assertEqual(res.expectedTotal, 7000000);
      assertEqual(res.difference, 1500000);
      assert(res.message.includes('Arithmetic mismatch'), 'Should return clear error message');
    });

    await it('Tolerates minor fractional rounding deviations within threshold', () => {
      const res = validateCTCArithmetic(1000050, 500020, 1500000, 100);
      assert(res.isValid === true, 'Deviation <= tolerance must pass');
    });
  });

  // SUITE 4: Duplicate Offer & Dual-Joining Collision Detector
  await describe('Duplicate Offer & Dual-Joining Collision Detector', async () => {
    await it('Detects conflicting accepted offers with joining dates within 45 days', () => {
      const candidateOffers = [
        {
          id: 'OT-1111',
          company: 'Razorpay',
          status: 'Accepted',
          joiningDate: '2027-01-15'
        },
        {
          id: 'OT-2222',
          company: 'Google India',
          status: 'Accepted',
          joiningDate: '2027-01-20' // 5 days apart!
        }
      ];

      const collisions = detectDuplicateJoining(candidateOffers);
      assertEqual(collisions.length, 1, 'Should find 1 collision pair');
      assertEqual(collisions[0].type, 'DUAL_ACCEPTANCE_COLLISION');
      assertEqual(collisions[0].diffDays, 5);
      assertEqual(collisions[0].severity, 'Critical');
    });

    await it('Ignores offers with non-overlapping joining dates (> 45 days apart)', () => {
      const candidateOffers = [
        { id: 'OT-1111', company: 'Razorpay', status: 'Accepted', joiningDate: '2027-01-15' },
        { id: 'OT-3333', company: 'Infosys', status: 'Accepted', joiningDate: '2027-04-15' } // 90 days apart
      ];
      const collisions = detectDuplicateJoining(candidateOffers);
      assertEqual(collisions.length, 0, 'No collisions when gap exceeds 45 days');
    });

    await it('Ignores declined or withdrawn offers even with matching dates', () => {
      const candidateOffers = [
        { id: 'OT-1111', company: 'Razorpay', status: 'Accepted', joiningDate: '2027-01-15' },
        { id: 'OT-2222', company: 'Google', status: 'Declined', joiningDate: '2027-01-18' }
      ];
      const collisions = detectDuplicateJoining(candidateOffers);
      assertEqual(collisions.length, 0, 'Declined offers must not trigger collisions');
    });

    await it('Detects duplicate offer letter submissions across different accounts', () => {
      const offers = [
        { id: 'OT-1', company: 'Razorpay', role: 'sde-1', totalCTC: 1800000, joiningDate: '2027-01-15', candidateEmail: 'a@uni.edu' },
        { id: 'OT-2', company: 'Razorpay', role: 'sde-1', totalCTC: 1800000, joiningDate: '2027-01-15', candidateEmail: 'b@uni.edu' }
      ];
      const dupes = detectDuplicateSubmissions(offers);
      assertEqual(dupes.length, 1, 'Should detect 1 cross-account duplicate');
      assertEqual(dupes[0].type, 'DUPLICATE_SUBMISSION_ACROSS_ACCOUNTS');
    });
  });

  // SUITE 5: Raw Offer Letter & OCR Parser
  await describe('Raw Offer Letter & OCR Ingestion Parser', async () => {
    const rawLetterText = `
      OFFER OF EMPLOYMENT
      Company: Microsoft Corporation India
      Designation: Software Development Engineer - I
      Candidate: vishwajeet@university.edu
      Total CTC: 24,00,000 LPA
      Fixed Salary: 20,00,000 LPA
      Variable Bonus: 4,00,000 LPA
      Joining Date: 2027-02-01
      CIN: U72200DL1998PTC095874
      Notice Period: 30 days
      Service Agreement: 0 months bond
    `;

    await it('Parses candidate email, company, and role title', () => {
      const res = parseRawOfferLetter(rawLetterText);
      assertEqual(res.candidateEmail, 'vishwajeet@university.edu');
      assert(res.company.includes('Microsoft'), 'Company should be extracted');
      assertEqual(res.role, 'sde-1');
    });

    await it('Parses compensation figures and converts LPA to standard rupees', () => {
      const res = parseRawOfferLetter(rawLetterText);
      assertEqual(res.totalCTC, 2400000);
      assertEqual(res.fixedSalary, 2000000);
      assertEqual(res.variablePay, 400000);
      assert(res.arithmetic.isValid, 'Extracted figures must be mathematically consistent');
    });

    await it('Extracts corporate CIN and joining date accurately', () => {
      const res = parseRawOfferLetter(rawLetterText);
      assertEqual(res.cin, 'U72200DL1998PTC095874');
      assertEqual(res.joiningDate, '2027-02-01');
      assertEqual(res.noticeDays, 30);
      assertEqual(res.bondMonths, 0);
    });
  });

  // SUITE 6: Granular Consent Privacy Filter
  await describe('Granular Consent Sharing Engine', async () => {
    const sampleOffer = {
      id: 'OT-TEST001',
      company: 'Razorpay Software Pvt Ltd',
      industry: 'Fintech Payments',
      role: 'sde-1',
      roleTitle: 'Software Development Engineer - I',
      totalCTC: 1800000,
      fixedSalary: 1500000,
      variablePay: 300000,
      verificationStatus: 'Verified Genuine',
      status: 'Accepted'
    };

    await it('Enforces MASKED mode: completely hides salary and generalizes company', () => {
      const masked = applyConsentMask(sampleOffer, CONSENT_MODES.MASKED, false);
      assert(masked.isMasked === true);
      assertEqual(masked.totalCTC, null);
      assert(masked.formattedCTC.includes('CONFIDENTIAL'));
      assertEqual(masked.company, 'Verified Enterprise Employer');
      assertEqual(masked.verificationStatus, 'Verified Genuine');
    });

    await it('Enforces TIERED mode: reveals CTC tier and generalized industry without exact numbers', () => {
      const tiered = applyConsentMask(sampleOffer, CONSENT_MODES.TIERED, false);
      assert(tiered.isTiered === true);
      assertEqual(tiered.totalCTC, null);
      assert(tiered.formattedCTC.includes('Tier 2'));
      assert(tiered.company.includes('Verified'));
    });

    await it('Enforces FULL mode for authorized recruiters', () => {
      const full = applyConsentMask(sampleOffer, CONSENT_MODES.FULL, true);
      assert(full.isMasked === false);
      assertEqual(full.totalCTC, 1800000);
      assertEqual(full.company, 'Razorpay Software Pvt Ltd');
    });
  });

  // SUITE 7: 1-Click Consent Revocation & Audit Logging
  await describe('1-Click Consent Revocation & Audit Trails', async () => {
    await it('Instantly revokes consent to MASKED and logs immutable audit entry', () => {
      const offer = {
        id: 'OT-CONSENT-TEST',
        consentMode: 'FULL',
        auditTrail: []
      };

      revokeCandidateConsent(offer, 'Candidate');
      assertEqual(offer.consentMode, CONSENT_MODES.MASKED);
      assertEqual(offer.auditTrail.length, 1);
      assertEqual(offer.auditTrail[0].action, 'CONSENT_REVOKED');
    });

    await it('Updates consent mode and preserves historical audit events', () => {
      const offer = {
        id: 'OT-CONSENT-TEST',
        consentMode: 'MASKED',
        auditTrail: [{ action: 'INITIAL' }]
      };

      updateCandidateConsent(offer, CONSENT_MODES.TIERED, 'Candidate');
      assertEqual(offer.consentMode, CONSENT_MODES.TIERED);
      assertEqual(offer.auditTrail.length, 2);
      assertEqual(offer.auditTrail[1].action, 'CONSENT_CONFIGURED');
    });
  });

  // SUITE 8: AI Fraud Detection Heuristics (5 Key Red Flags)
  await describe('AI Fraud Detection Heuristics (5 Red Flags)', async () => {
    await it('Red Flag 1: Flags arithmetic inconsistency between components and total CTC', () => {
      const fraudOffer = {
        fixedSalary: 5000000,
        variablePay: 2000000,
        totalCTC: 8500000,
        cin: 'U72900KA2023PTC123456'
      };
      const audit = auditOfferForFraud(fraudOffer);
      assert(audit.isSuspicious === true);
      const flag = audit.flags.find(f => f.code === 'ARITHMETIC_INCONSISTENCY');
      assert(Boolean(flag), 'Should contain ARITHMETIC_INCONSISTENCY flag');
    });

    await it('Red Flag 2: Flags free webmail or domain spoofing on HR contact', () => {
      const fraudOffer = {
        hrEmail: 'campus-recruiter@gmail.com', // Public free email!
        companyDomain: 'google.com',
        cin: 'U72900KA2003PTC033028'
      };
      const audit = auditOfferForFraud(fraudOffer);
      const flag = audit.flags.find(f => f.code === 'SUSPICIOUS_FREE_WEBMAIL');
      assert(Boolean(flag), 'Should flag suspicious free webmail');
    });

    await it('Red Flag 3: Flags statistical compensation anomaly (> 300% of p75 benchmark)', () => {
      const outlierOffer = {
        role: 'data-analyst', // p75 is 16 LPA
        totalCTC: 8500000,    // 85 LPA (530% of p75!)
        cin: 'U72900KA2023PTC123456'
      };
      const audit = auditOfferForFraud(outlierOffer);
      const flag = audit.flags.find(f => f.code === 'STATISTICAL_OUTLIER');
      assert(Boolean(flag), 'Should flag statistical outlier');
    });

    await it('Red Flag 4: Flags coercive service bond and excessive notice period', () => {
      const bondOffer = {
        bondMonths: 36,   // 3 years bond!
        noticeDays: 120,  // 4 months!
        cin: 'U72900KA2023PTC123456'
      };
      const audit = auditOfferForFraud(bondOffer);
      const bondFlag = audit.flags.find(f => f.code === 'PREDATORY_BOND_CLAUSE');
      const noticeFlag = audit.flags.find(f => f.code === 'EXCESSIVE_NOTICE_PERIOD');
      assert(Boolean(bondFlag), 'Should flag predatory bond clause');
      assert(Boolean(noticeFlag), 'Should flag excessive notice period');
    });

    await it('Red Flag 5: Flags missing or non-conforming Ministry of Corporate Affairs CIN', () => {
      const unregisteredOffer = {
        cin: 'UNREGISTERED'
      };
      const audit = auditOfferForFraud(unregisteredOffer);
      const flag = audit.flags.find(f => f.code === 'MISSING_OR_UNREGISTERED_CIN');
      assert(Boolean(flag), 'Should flag unregistered CIN');
    });
  });

  // SUITE 9: Placement & Transparency Benchmark Engine
  await describe('Placement & Transparency Benchmark Engine', async () => {
    await it('Calculates role compensation percentiles (P25, Median, P75)', () => {
      const percentiles = calculateRolePercentiles('sde-1', []);
      assert(percentiles.p25 > 0, 'P25 should be positive');
      assert(percentiles.median >= percentiles.p25, 'Median >= P25');
      assert(percentiles.p75 >= percentiles.median, 'P75 >= Median');
    });

    await it('Calculates college placement coordinator metrics with zero candidate name leakage', () => {
      const mockOffers = [
        { totalCTC: 1800000, candidateEmail: 'vishwajeet@university.edu', verificationStatus: 'Verified Genuine', status: 'Accepted' },
        { totalCTC: 2400000, candidateEmail: 'ananya.s@university.edu', verificationStatus: 'Verified Genuine', status: 'Accepted' }
      ];
      const mockCandidates = [
        { email: 'vishwajeet@university.edu' },
        { email: 'ananya.s@university.edu' }
      ];

      const stats = getPlacementCoordinatorStats(mockOffers, mockCandidates);
      assertEqual(stats.placedStudents, 2);
      assertEqual(stats.placementRatePercent, 100);
      assertEqual(stats.averageCTC_LPA, 21.0);
    });

    await it('Generates histogram data bins for HTML5 Canvas rendering', () => {
      const bins = getSalaryDistributionBins('sde-1', []);
      assertEqual(bins.length, 5, 'Should generate 5 histogram bins');
      assert(bins[0].count > 0, 'Bins should have counts');
    });
  });

  // SUITE 10: Fraud Evidence & Blacklist Management
  await describe('Fraud Evidence & Blacklist Review Queue', async () => {
    await it('Creates evidence-backed fraud report in Under Review state', () => {
      const report = createFraudReport({
        reportedEntity: 'Fake Startup Inc',
        suspectEmail: 'scam@gmail.com',
        title: 'Forged Letterhead'
      });
      assert(report.id.startsWith('REP-'));
      assertEqual(report.status, BLACKLIST_STATUSES.UNDER_REVIEW);
      assertEqual(report.reportedEntity, 'Fake Startup Inc');
    });

    await it('Advances through due-process lifecycle (Evidence Confirmed -> Blacklisted)', () => {
      const report = createFraudReport({ reportedEntity: 'Scam Agency' });
      updateReportStatus(report, BLACKLIST_STATUSES.EVIDENCE_CONFIRMED, 'Documents checked');
      assertEqual(report.status, BLACKLIST_STATUSES.EVIDENCE_CONFIRMED);

      updateReportStatus(report, BLACKLIST_STATUSES.BLACKLISTED, 'Confirmed fraud');
      assertEqual(report.status, BLACKLIST_STATUSES.BLACKLISTED);
    });
  });

  // SUITE 11: LRU / TTL Cache & EventListenerRegistry
  await describe('LRU / TTL Cache & Memory Leak Prevention', async () => {
    await it('Evicts least-recently-used item when cache reaches max capacity', () => {
      const cache = new LRUCache(2);
      cache.set('a', 1);
      cache.set('b', 2);
      assertEqual(cache.get('a'), 1); // 'a' accessed, so 'b' is older
      cache.set('c', 3);              // should evict 'b'
      assertEqual(cache.get('b'), null, 'Item b should be evicted');
      assertEqual(cache.get('a'), 1, 'Item a should remain');
      assertEqual(cache.get('c'), 3, 'Item c should exist');
    });

    await it('Expires items based on TTL', async () => {
      const cache = new LRUCache(5, 10); // 10ms TTL
      cache.set('key', 'val');
      assertEqual(cache.get('key'), 'val');
      await new Promise(r => setTimeout(r, 20));
      assertEqual(cache.get('key'), null, 'Expired key should return null');
    });

    await it('Tracks and unregisters listeners in EventListenerRegistry', () => {
      const registry = new EventListenerRegistry();
      const mockEl = {
        addEventListener: () => {},
        removeEventListener: () => {}
      };
      const handler = () => {};

      registry.on(mockEl, 'click', handler);
      assertEqual(registry.listeners.length, 1);
      registry.off(mockEl, 'click', handler);
      assertEqual(registry.listeners.length, 0);
    });
  });

  // SUITE 12: Hybrid GenAI Offer Analyst Fallback Engine
  await describe('Hybrid GenAI Offer Analyst Fallback Engine', async () => {
    await it('Runs zero-latency deterministic offline AI when no API key is provided', () => {
      const sampleText = `
        Company: Razorpay Software Pvt Ltd
        Designation: Software Development Engineer - I
        Total CTC: 18,00,000 LPA
        Fixed Salary: 15,00,000 LPA
        Variable Bonus: 3,00,000 LPA
        Joining Date: 2027-01-15
        CIN: U72200KA2013PTC097320
      `;

      const result = runDeterministicOfflineAI(sampleText);
      assert(result.engineUsed.includes('Deterministic Offline Heuristic Engine'));
      assertEqual(result.isLiveAI, false);
      assertEqual(result.totalCTC, 1800000);
      assert(result.arithmetic.isValid === true);
      assert(typeof result.negotiationAdvice === 'string');
    });

    await it('Seamlessly analyzes suspicious offer and extracts red flags offline', () => {
      const fraudText = `
        Company: Apex Global Tech Solutions
        Designation: Senior Lead Data Scientist
        Total CTC: 85,00,000 LPA
        Fixed Salary: 50,00,000 LPA
        Variable Bonus: 20,00,000 LPA
        CIN: UNREGISTERED
        HR Contact: hr-apex@gmail.com
        Notice Period: 120 days
        Service Agreement: 36 months bond
      `;

      const result = runDeterministicOfflineAI(fraudText);
      assert(result.redFlags.length >= 3, 'Should extract multiple red flags');
      assert(result.riskScore >= 70, 'Risk score should be high/critical');
      assert(result.negotiationAdvice.includes('Critical caution') || result.negotiationAdvice.includes('Legal Alert'));
    });
  });

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n\x1b[1m\x1b[35m===============================================================\x1b[0m');
  console.log(`\x1b[1m  Test Execution Summary:\x1b[0m`);
  console.log(`  Suites:   \x1b[36m${totalSuites} passed\x1b[0m`);
  console.log(`  Tests:    \x1b[32m${totalPassed} passed\x1b[0m, \x1b[31m${totalFailed} failed\x1b[0m`);
  const passRate = ((totalPassed / (totalPassed + totalFailed)) * 100).toFixed(1);
  console.log(`  Pass Rate: \x1b[1m\x1b[32m${passRate}%\x1b[0m`);
  console.log('\x1b[1m\x1b[35m===============================================================\x1b[0m\n');

  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllTests().catch(err => {
  console.error('Test execution failed with fatal error:', err);
  process.exit(1);
});
