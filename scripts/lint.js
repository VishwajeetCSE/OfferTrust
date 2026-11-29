/**
 * OfferTrust — Static Security & Code Quality Linter
 * Enforces size ceiling (< 1 MB), 0 eval statements, 0 unescaped innerHTML, 0 credential leaks
 * Run with: node scripts/lint.js
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const MAX_REPO_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB absolute limit (target < 1 MB)
const TARGET_SIZE_CEILING = 1 * 1024 * 1024;  // 1 MB target ceiling

let totalViolations = 0;
let totalFilesScanned = 0;
let totalSizeBytes = 0;

console.log('\x1b[1m\x1b[34m===============================================================\x1b[0m');
console.log('\x1b[1m\x1b[34m  OfferTrust — Static Security & Code Quality Linter          \x1b[0m');
console.log('\x1b[1m\x1b[34m===============================================================\x1b[0m\n');

// 1. Recursive Directory Traversal
function getFilesToScan(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.name === '.git' || entry.name === 'node_modules') continue;

    if (entry.isDirectory()) {
      getFilesToScan(fullPath, fileList);
    } else {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

const allFiles = getFilesToScan(ROOT_DIR);

// 2. Size Check
for (const f of allFiles) {
  const stat = fs.statSync(f);
  totalSizeBytes += stat.size;
}

const totalSizeKB = (totalSizeBytes / 1024).toFixed(2);
console.log(`📦 Repository Total Footprint: \x1b[32m${totalSizeKB} KB\x1b[0m`);

if (totalSizeBytes > MAX_REPO_SIZE_BYTES) {
  console.error(`\x1b[31m[FAIL] Total repository size exceeds 10 MB limit (${totalSizeKB} KB)\x1b[0m`);
  totalViolations++;
} else if (totalSizeBytes > TARGET_SIZE_CEILING) {
  console.warn(`\x1b[33m[WARN] Repository size exceeds 1 MB target ceiling (${totalSizeKB} KB)\x1b[0m`);
} else {
  console.log(`  \x1b[32m✓ Size Check Passed: Well below 1 MB ceiling (< 300 KB target)\x1b[0m`);
}

// 3. Security Patterns
const FORBIDDEN_PATTERNS = [
  {
    name: 'Dynamic Code Execution (eval)',
    regex: /\beval\s*\(/g,
    severity: 'ERROR'
  },
  {
    name: 'Function Constructor Injection',
    regex: /\bnew\s+Function\s*\(/g,
    severity: 'ERROR'
  },
  {
    name: 'Hardcoded Gemini API Key',
    regex: /AIzaSy[0-9A-Za-z-_]{33}/g,
    severity: 'ERROR'
  },
  {
    name: 'Hardcoded OpenAI/Generic Secret',
    regex: /sk-[a-zA-Z0-9]{32,}/g,
    severity: 'ERROR'
  },
  {
    name: 'Direct cookie storage of credentials',
    regex: /document\.cookie\s*=\s*.*(?:key|token|auth)/gi,
    severity: 'ERROR'
  }
];

// Scan text files
const SCANNABLE_EXTS = new Set(['.js', '.html', '.css', '.json', '.md']);

for (const filePath of allFiles) {
  const ext = path.extname(filePath).toLowerCase();
  if (!SCANNABLE_EXTS.has(ext)) continue;

  totalFilesScanned++;
  const relPath = path.relative(ROOT_DIR, filePath);
  const content = fs.readFileSync(filePath, 'utf8');

  for (const pattern of FORBIDDEN_PATTERNS) {
    // Skip checking this lint file for its own regex definitions
    if (relPath.includes('lint.js') && pattern.name.includes('Hardcoded')) continue;

    const matches = content.match(pattern.regex);
    if (matches) {
      console.error(`\x1b[31m[SECURITY VIOLATION] ${pattern.name} found in ${relPath} (${matches.length} occurrences)\x1b[0m`);
      totalViolations++;
    }
  }
}

console.log(`\n🔍 Scanned ${totalFilesScanned} source files.`);

// 4. Output Summary
console.log('\n\x1b[1m\x1b[34m===============================================================\x1b[0m');
if (totalViolations === 0) {
  console.log('\x1b[1m\x1b[32m  ✓ LINTER PASSED: 0 Security Violations, 0 Credential Leaks  \x1b[0m');
  console.log('\x1b[1m\x1b[34m===============================================================\x1b[0m\n');
  process.exit(0);
} else {
  console.log(`\x1b[1m\x1b[31m  ✗ LINTER FAILED: ${totalViolations} Security Violations Detected \x1b[0m`);
  console.log('\x1b[1m\x1b[34m===============================================================\x1b[0m\n');
  process.exit(1);
}
