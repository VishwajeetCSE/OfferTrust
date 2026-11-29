/**
 * OfferTrust — Hybrid GenAI Offer Analyst
 * Google Gemini 1.5/2.0 Flash REST API + Zero-Latency Deterministic Offline Heuristic Engine
 * @module ai
 */

import { MEMORY_VAULT } from './security.js';
import { parseRawOfferLetter } from './offer-engine.js';
import { auditOfferForFraud } from './fraud-engine.js';
import { calculateRolePercentiles } from './benchmark-engine.js';

/**
 * Analyzes offer letter text with Hybrid GenAI architecture.
 * If Gemini API Key exists in the Ephemeral Memory Vault, calls the Google Gemini REST API.
 * Otherwise, seamlessly falls back to the deterministic offline intelligence engine with 0 ms latency.
 *
 * @param {string} rawText
 * @param {Object} [options={}]
 * @returns {Promise<Object>}
 */
export async function analyzeOfferWithAI(rawText, options = {}) {
  const apiKey = MEMORY_VAULT.getApiKey();

  // If Gemini API Key is available in RAM Vault, attempt Live API Call
  if (apiKey) {
    try {
      return await callGeminiFlashAPI(rawText, apiKey, options);
    } catch (err) {
      console.warn('Gemini Live API call failed, falling back to Deterministic Offline AI:', err);
      // Seamlessly fall back
    }
  }

  // Deterministic Offline Intelligence Fallback (0 ms latency, 0 external deps)
  return runDeterministicOfflineAI(rawText);
}

/**
 * Calls Google Gemini REST API
 * @param {string} rawText
 * @param {string} apiKey
 * @param {Object} options
 * @returns {Promise<Object>}
 */
async function callGeminiFlashAPI(rawText, apiKey, options = {}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = `You are the OfferTrust AI Principal Legal and Recruitment Auditor. Analyze the following Indian campus recruitment offer letter text.
Output MUST be strict JSON matching this schema:
{
  "summary": "2 sentence executive summary of the offer",
  "candidateEmail": "extracted candidate email or empty string",
  "company": "company name",
  "role": "sde-1 | sde-2 | data-analyst | product-manager | devops-engineer | aiml-engineer",
  "roleTitle": "Exact role title",
  "totalCTC": number (in INR rupees),
  "fixedSalary": number (in INR rupees),
  "variablePay": number (in INR rupees),
  "joiningDate": "YYYY-MM-DD or empty string",
  "cin": "Corporate Identity Number or empty string",
  "noticeDays": number of notice days,
  "bondMonths": number of bond months (0 if none),
  "redFlags": [
    { "code": "STRING", "severity": "Critical|High|Medium", "message": "STRING" }
  ],
  "negotiationAdvice": "Actionable advice for the candidate"
}

Offer Letter Text:
"""
${rawText.slice(0, 4000)}
"""`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP Error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const textOutput = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOutput) {
    throw new Error('Empty response from Gemini API');
  }

  const parsed = JSON.parse(textOutput);
  parsed.engineUsed = 'Google Gemini 1.5 Flash (Live Cloud AI)';
  parsed.isLiveAI = true;
  return parsed;
}

/**
 * Deterministic Offline Heuristic Intelligence Engine
 * Instantaneous, 0 dependencies, handles arithmetic, red flags, benchmarks, and advice.
 * @param {string} rawText
 * @returns {Object}
 */
export function runDeterministicOfflineAI(rawText) {
  const parsed = parseRawOfferLetter(rawText);
  const fraudAudit = auditOfferForFraud(parsed);
  const bench = calculateRolePercentiles(parsed.role);

  // Generate negotiation & strategic recommendations
  const adviceList = [];
  const ctcLPA = parsed.totalCTC / 100000;

  if (fraudAudit.isSuspicious) {
    adviceList.push(`⚠️ Critical caution: Offer triggered ${fraudAudit.flags.length} red flags. Request official HR verification from a company corporate domain.`);
  }

  if (ctcLPA < bench.median) {
    const diff = (bench.median - ctcLPA).toFixed(1);
    adviceList.push(`Negotiation Potential: Offered CTC (₹${ctcLPA.toFixed(1)} LPA) is ₹${diff} LPA below the market median (₹${bench.median} LPA) for ${bench.title}.`);
  } else {
    adviceList.push(`Strong Compensation: Offered CTC (₹${ctcLPA.toFixed(1)} LPA) meets or exceeds market median benchmarks.`);
  }

  if (parsed.bondMonths > 0) {
    adviceList.push(`Legal Alert: ${parsed.bondMonths}-month bond clause may violate Section 27 of the Indian Contract Act. Seek legal or placement coordinator review before signing.`);
  }

  if (!parsed.arithmetic.isValid) {
    adviceList.push(`Accounting Alert: Request an updated annexure from HR resolving the ₹${parsed.arithmetic.difference.toLocaleString('en-IN')} arithmetic deviation.`);
  }

  return {
    engineUsed: 'Deterministic Offline Heuristic Engine (0 ms latency, Air-Gapped)',
    isLiveAI: false,
    summary: `Offer from ${parsed.company} for ${parsed.roleTitle} with total CTC of ₹${ctcLPA.toFixed(1)} LPA. Risk evaluation: ${fraudAudit.severity} (${fraudAudit.riskScore}/100).`,
    candidateEmail: parsed.candidateEmail,
    company: parsed.company,
    role: parsed.role,
    roleTitle: parsed.roleTitle,
    totalCTC: parsed.totalCTC,
    fixedSalary: parsed.fixedSalary,
    variablePay: parsed.variablePay,
    joiningDate: parsed.joiningDate,
    cin: parsed.cin,
    noticeDays: parsed.noticeDays,
    bondMonths: parsed.bondMonths,
    redFlags: fraudAudit.flags,
    riskScore: fraudAudit.riskScore,
    severity: fraudAudit.severity,
    arithmetic: parsed.arithmetic,
    marketBenchmark: bench,
    negotiationAdvice: adviceList.join(' ')
  };
}
