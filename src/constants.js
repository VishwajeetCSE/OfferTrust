/**
 * OfferTrust — Constants & Configuration
 * Master Domain Definitions, Role Benchmarks, and Demo Datasets
 * @module constants
 */

export const OFFER_STATUSES = Object.freeze({
  OFFERED: 'Offered',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn',
  JOINED: 'Joined',
  REVOKED: 'Revoked',
  FLAGGED: 'Flagged'
});

export const VERIFICATION_STATUSES = Object.freeze({
  VERIFIED_GENUINE: 'Verified Genuine',
  PENDING_AUDIT: 'Pending HR Audit',
  REJECTED_FRAUD: 'Rejected / Fraud',
  EXPIRED: 'Expired'
});

export const CONSENT_MODES = Object.freeze({
  MASKED: 'MASKED',     // Shows verified status only, hides salary & company
  TIERED: 'TIERED',     // Shows role & salary tier, generalized company
  FULL: 'FULL'          // Full compensation & company details visible to verified HR
});

export const BLACKLIST_STATUSES = Object.freeze({
  UNDER_REVIEW: 'Under Review',
  EVIDENCE_CONFIRMED: 'Evidence Confirmed',
  BLACKLISTED: 'Blacklisted',
  APPEAL_GRANTED: 'Appeal Granted'
});

/**
 * Real-time Indian tech recruitment compensation benchmarks (CTC in LPA - INR Lakhs Per Annum)
 */
export const ROLE_BENCHMARKS = Object.freeze({
  'sde-1': {
    title: 'Software Development Engineer - I',
    p25: 8.5,
    median: 14.0,
    p75: 22.0,
    max: 45.0,
    sampleCount: 1420,
    standardNoticeDays: 30,
    maxFairBondMonths: 0
  },
  'sde-2': {
    title: 'Software Development Engineer - II',
    p25: 18.0,
    median: 28.0,
    p75: 42.0,
    max: 75.0,
    sampleCount: 980,
    standardNoticeDays: 60,
    maxFairBondMonths: 0
  },
  'data-analyst': {
    title: 'Data Analyst',
    p25: 6.0,
    median: 10.5,
    p75: 16.0,
    max: 28.0,
    sampleCount: 650,
    standardNoticeDays: 30,
    maxFairBondMonths: 0
  },
  'product-manager': {
    title: 'Associate / Product Manager',
    p25: 14.0,
    median: 22.0,
    p75: 35.0,
    max: 60.0,
    sampleCount: 420,
    standardNoticeDays: 60,
    maxFairBondMonths: 0
  },
  'devops-engineer': {
    title: 'DevOps / Cloud Engineer',
    p25: 9.0,
    median: 16.0,
    p75: 25.0,
    max: 48.0,
    sampleCount: 510,
    standardNoticeDays: 30,
    maxFairBondMonths: 0
  },
  'aiml-engineer': {
    title: 'AI / Machine Learning Engineer',
    p25: 12.0,
    median: 20.0,
    p75: 32.0,
    max: 65.0,
    sampleCount: 780,
    standardNoticeDays: 30,
    maxFairBondMonths: 0
  }
});

/**
 * Corporate Identity Registry (Verified Employer Badges with CIN & GSTIN)
 */
export const VERIFIED_EMPLOYERS = Object.freeze([
  {
    id: 'EMP-001',
    name: 'Google India Pvt Ltd',
    domain: 'google.com',
    cin: 'U72900KA2003PTC033028',
    gstin: '29AABCG1234D1Z5',
    industry: 'Technology / Cloud & AI',
    isVerified: true
  },
  {
    id: 'EMP-002',
    name: 'Microsoft Corporation India',
    domain: 'microsoft.com',
    cin: 'U72200DL1998PTC095874',
    gstin: '07AAACM4321E1ZQ',
    industry: 'Enterprise Software & Cloud',
    isVerified: true
  },
  {
    id: 'EMP-003',
    name: 'Razorpay Software Pvt Ltd',
    domain: 'razorpay.com',
    cin: 'U72200KA2013PTC097320',
    gstin: '29AABCR8765F1Z2',
    industry: 'Fintech Payments',
    isVerified: true
  },
  {
    id: 'EMP-004',
    name: 'Zerodha Broking Limited',
    domain: 'zerodha.com',
    cin: 'U65929KA2018PTC116540',
    gstin: '29AABCZ9988G1ZK',
    industry: 'Fintech / Capital Markets',
    isVerified: true
  },
  {
    id: 'EMP-005',
    name: 'Infosys Limited',
    domain: 'infosys.com',
    cin: 'L85110KA1981PLC013115',
    gstin: '29AABCI1122H1ZN',
    industry: 'IT Services & Consulting',
    isVerified: true
  },
  {
    id: 'EMP-006',
    name: 'Tata Consultancy Services',
    domain: 'tcs.com',
    cin: 'L22210MH1995PLC084781',
    gstin: '27AAACT5566J1ZM',
    industry: 'IT Services & Consulting',
    isVerified: true
  },
  {
    id: 'EMP-007',
    name: 'Zomato Limited',
    domain: 'zomato.com',
    cin: 'L93030DL2010PLC198141',
    gstin: '07AAACZ3344K1ZP',
    industry: 'Consumer Tech & Logistics',
    isVerified: true
  }
]);

/**
 * Initial Demo Candidates
 */
export const INITIAL_DEMO_CANDIDATES = Object.freeze([
  {
    id: 'CAN-101',
    name: 'Vishwajeet Kumar',
    email: 'vishwajeet@university.edu',
    college: 'Apex Institute of Technology',
    branch: 'Computer Science & Engineering',
    graduationYear: 2026,
    activeOffersCount: 2
  },
  {
    id: 'CAN-102',
    name: 'Ananya Sharma',
    email: 'ananya.s@university.edu',
    college: 'Apex Institute of Technology',
    branch: 'Data Science & AI',
    graduationYear: 2026,
    activeOffersCount: 1
  },
  {
    id: 'CAN-103',
    name: 'Rohit Verma',
    email: 'rohit.v@techcampus.in',
    college: 'National Institute of Engineering',
    branch: 'Information Technology',
    graduationYear: 2026,
    activeOffersCount: 2
  },
  {
    id: 'CAN-104',
    name: 'Priya Patel',
    email: 'priya.patel@engineering.ac.in',
    college: 'Metro State University',
    branch: 'Computer Science & Engineering',
    graduationYear: 2026,
    activeOffersCount: 1
  }
]);

/**
 * Initial Demo Offers with Pre-calculated Verification Hashes
 */
export const INITIAL_DEMO_OFFERS = [
  {
    id: 'OT-1579BB1A2AC02799',
    company: 'Razorpay Software Pvt Ltd',
    companyId: 'EMP-003',
    companyDomain: 'razorpay.com',
    cin: 'U72200KA2013PTC097320',
    candidateName: 'Vishwajeet Kumar',
    candidateEmail: 'vishwajeet@university.edu',
    role: 'sde-1',
    roleTitle: 'Software Development Engineer - I',
    totalCTC: 1800000,      // ₹18.0 LPA
    fixedSalary: 1500000,   // ₹15.0 LPA
    variablePay: 300000,    // ₹3.0 LPA
    location: 'Bangalore / Hybrid',
    issueDate: '2026-10-15',
    expiryDate: '2026-11-30',
    joiningDate: '2027-01-15',
    status: 'Accepted',
    verificationStatus: 'Verified Genuine',
    consentMode: 'TIERED',
    hrEmail: 'campus-recruitment@razorpay.com',
    noticeDays: 30,
    bondMonths: 0,
    auditTrail: [
      { action: 'OFFER_ISSUED', timestamp: '2026-10-15T10:30:00Z', actor: 'HR (EMP-003)', note: 'Cryptographic offer token generated' },
      { action: 'OFFER_ACCEPTED', timestamp: '2026-10-20T14:15:00Z', actor: 'Candidate (CAN-101)', note: 'Candidate accepted offer terms' },
      { action: 'CONSENT_CONFIGURED', timestamp: '2026-10-20T14:16:00Z', actor: 'Candidate (CAN-101)', note: 'Sharing level set to TIERED' }
    ]
  },
  {
    id: 'OT-3618B1F36039747E',
    company: 'Google India Pvt Ltd',
    companyId: 'EMP-001',
    companyDomain: 'google.com',
    cin: 'U72900KA2003PTC033028',
    candidateName: 'Vishwajeet Kumar',
    candidateEmail: 'vishwajeet@university.edu',
    role: 'sde-1',
    roleTitle: 'Software Development Engineer - I',
    totalCTC: 2800000,      // ₹28.0 LPA
    fixedSalary: 2300000,   // ₹23.0 LPA
    variablePay: 500000,    // ₹5.0 LPA
    location: 'Hyderabad',
    issueDate: '2026-10-25',
    expiryDate: '2026-12-10',
    joiningDate: '2027-01-20', // Close to Razorpay date! Shows Dual Acceptance Collision demo
    status: 'Offered',
    verificationStatus: 'Verified Genuine',
    consentMode: 'MASKED',
    hrEmail: 'university-talent@google.com',
    noticeDays: 30,
    bondMonths: 0,
    auditTrail: [
      { action: 'OFFER_ISSUED', timestamp: '2026-10-25T09:00:00Z', actor: 'HR (EMP-001)', note: 'Cryptographic offer token generated' },
      { action: 'CONSENT_CONFIGURED', timestamp: '2026-10-26T11:00:00Z', actor: 'Candidate (CAN-101)', note: 'Candidate set consent to MASKED' }
    ]
  },
  {
    id: 'OT-EFB8B08B76B48993',
    company: 'Microsoft Corporation India',
    companyId: 'EMP-002',
    companyDomain: 'microsoft.com',
    cin: 'U72200DL1998PTC095874',
    candidateName: 'Ananya Sharma',
    candidateEmail: 'ananya.s@university.edu',
    role: 'aiml-engineer',
    roleTitle: 'AI / Machine Learning Engineer',
    totalCTC: 2400000,      // ₹24.0 LPA
    fixedSalary: 2000000,   // ₹20.0 LPA
    variablePay: 400000,    // ₹4.0 LPA
    location: 'Bangalore',
    issueDate: '2026-10-10',
    expiryDate: '2026-11-20',
    joiningDate: '2027-02-01',
    status: 'Accepted',
    verificationStatus: 'Verified Genuine',
    consentMode: 'FULL',
    hrEmail: 'in-careers@microsoft.com',
    noticeDays: 30,
    bondMonths: 0,
    auditTrail: [
      { action: 'OFFER_ISSUED', timestamp: '2026-10-10T12:00:00Z', actor: 'HR (EMP-002)', note: 'Cryptographic offer token generated' },
      { action: 'OFFER_ACCEPTED', timestamp: '2026-10-14T16:30:00Z', actor: 'Candidate (CAN-102)', note: 'Offer accepted' },
      { action: 'CONSENT_CONFIGURED', timestamp: '2026-10-14T16:31:00Z', actor: 'Candidate (CAN-102)', note: 'Consent granted: FULL' }
    ]
  },
  {
    id: 'OT-695B83AF771DDE66',
    company: 'Infosys Limited',
    companyId: 'EMP-005',
    companyDomain: 'infosys.com',
    cin: 'L85110KA1981PLC013115',
    candidateName: 'Rohit Verma',
    candidateEmail: 'rohit.v@techcampus.in',
    role: 'sde-1',
    roleTitle: 'Systems Engineer Specialist',
    totalCTC: 950000,       // ₹9.5 LPA
    fixedSalary: 800000,
    variablePay: 150000,
    location: 'Pune',
    issueDate: '2026-09-20',
    expiryDate: '2026-10-30',
    joiningDate: '2027-01-10',
    status: 'Accepted',
    verificationStatus: 'Verified Genuine',
    consentMode: 'TIERED',
    hrEmail: 'freshers@infosys.com',
    noticeDays: 60,
    bondMonths: 0,
    auditTrail: [
      { action: 'OFFER_ISSUED', timestamp: '2026-09-20T10:00:00Z', actor: 'HR (EMP-005)', note: 'Official placement offer' },
      { action: 'OFFER_ACCEPTED', timestamp: '2026-09-25T11:20:00Z', actor: 'Candidate (CAN-103)', note: 'Accepted' }
    ]
  },
  {
    id: 'OT-5400B1A9A211D990',
    company: 'Tata Consultancy Services',
    companyId: 'EMP-006',
    companyDomain: 'tcs.com',
    cin: 'L22210MH1995PLC084781',
    candidateName: 'Rohit Verma',
    candidateEmail: 'rohit.v@techcampus.in',
    role: 'sde-1',
    roleTitle: 'Digital Innovator Engineer',
    totalCTC: 1100000,      // ₹11.0 LPA
    fixedSalary: 950000,
    variablePay: 150000,
    location: 'Mumbai',
    issueDate: '2026-10-01',
    expiryDate: '2026-11-15',
    joiningDate: '2027-01-18', // 8 days apart from Infosys - dual acceptance trigger!
    status: 'Accepted',
    verificationStatus: 'Verified Genuine',
    consentMode: 'FULL',
    hrEmail: 'campus.hiring@tcs.com',
    noticeDays: 60,
    bondMonths: 0,
    auditTrail: [
      { action: 'OFFER_ISSUED', timestamp: '2026-10-01T15:00:00Z', actor: 'HR (EMP-006)', note: 'Digital Innovator Offer' },
      { action: 'OFFER_ACCEPTED', timestamp: '2026-10-05T18:00:00Z', actor: 'Candidate (CAN-103)', note: 'Accepted TCS offer' }
    ]
  },
  {
    id: 'OT-FORGED-TAMPER85L',
    company: 'Apex Global Tech Solutions',
    companyId: 'UNV-999',
    companyDomain: 'apexglobaltech.fake',
    cin: 'UNREGISTERED',
    candidateName: 'Priya Patel',
    candidateEmail: 'priya.patel@engineering.ac.in',
    role: 'data-analyst',
    roleTitle: 'Senior Lead Data Scientist',
    totalCTC: 8500000,      // ₹85 LPA for fresher (Anomaly: >300% p75!)
    fixedSalary: 5000000,
    variablePay: 2000000,   // 50 + 20 = 70 != 85 (Arithmetic error!)
    location: 'Remote',
    issueDate: '2026-11-01',
    expiryDate: '2026-11-10',
    joiningDate: '2026-11-20',
    status: 'Flagged',
    verificationStatus: 'Rejected / Fraud',
    consentMode: 'FULL',
    hrEmail: 'hr-director-apex@gmail.com', // Free webmail instead of corporate domain!
    noticeDays: 120,                       // 4-month predatory notice
    bondMonths: 36,                        // Coercive 3-year bond clause
    auditTrail: [
      { action: 'FLAGGED_BY_AI', timestamp: '2026-11-02T10:11:00Z', actor: 'System (OfferTrust AI)', note: '3 critical red flags triggered: Arithmetic mismatch, Domain mismatch, Outlier compensation' },
      { action: 'REPORTED_TO_BLACKLIST', timestamp: '2026-11-02T11:45:00Z', actor: 'Placement Officer', note: 'Referred to verification board for blacklisting' }
    ]
  }
];

/**
 * Initial Blacklist & Fraud Evidence Queue
 */
export const INITIAL_BLACKLIST_ENTRIES = [
  {
    id: 'REP-701',
    reportedEntity: 'Apex Global Tech Solutions',
    entityType: 'Company / Recruiter',
    suspectEmail: 'hr-director-apex@gmail.com',
    claimedDomain: 'apexglobaltech.fake',
    reasonCode: 'FORGED_LETTER_AND_ARITHMETIC_FRAUD',
    title: 'Fabricated ₹85 LPA Fresher Offer with Gmail Recruiter',
    description: 'Entity issued multiple offer letters to 4th year students with invalid mathematical compensation calculations and unverified GST/CIN numbers.',
    evidenceSnippet: 'Fixed ₹50L + Var ₹20L = CTC ₹85L. Email sent from free Gmail account claiming to represent an offshore unicorn.',
    reportedBy: 'College Placement Coordinator (Apex Institute)',
    reportedDate: '2026-11-02',
    status: 'Blacklisted',
    riskScore: 95,
    appealNotes: 'Entity failed to produce incorporation certificate or valid company domain within 14-day cure window.'
  },
  {
    id: 'REP-702',
    reportedEntity: 'CloudSprint Global Consultants',
    entityType: 'Staffing Agency',
    suspectEmail: 'careers@cloudsprint-careers.in',
    claimedDomain: 'cloudsprint-careers.in',
    reasonCode: 'BOND_EXTORTION_GHOST_OFFER',
    title: 'Predatory 3-Year Bond with Demand for Security Deposit',
    description: 'Demanded original degree certificates and ₹50,000 security deposit as precondition for training onboarding.',
    evidenceSnippet: 'Offer Letter Clause 14: "Candidate must submit physical B.Tech degree certificates to HR vault until completion of 36 months."',
    reportedBy: 'Candidate (CAN-104)',
    reportedDate: '2026-11-12',
    status: 'Evidence Confirmed',
    riskScore: 90,
    appealNotes: 'Under legal review by college placement consortium.'
  },
  {
    id: 'REP-703',
    reportedEntity: 'NextGen Innovate Labs',
    entityType: 'Startup',
    suspectEmail: 'founder@nextgeninnovate.co',
    claimedDomain: 'nextgeninnovate.co',
    reasonCode: 'DOMAIN_SPOOF_INFLATED_TITLE',
    title: 'Misleading Designation & Ghost Company Registration',
    description: 'Claimed partnership with Tier-1 bank without valid business registration; website domain parked on GoDaddy registrar.',
    evidenceSnippet: 'Domain registered 3 days prior to issuing offer letters to campus candidates.',
    reportedBy: 'HR (EMP-003)',
    reportedDate: '2026-11-20',
    status: 'Under Review',
    riskScore: 70,
    appealNotes: 'Pending response from claimed founder with Ministry of Corporate Affairs ROC documentation.'
  }
];
