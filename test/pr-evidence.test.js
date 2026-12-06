import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildVerifiedPrEvidence, formatVerifiedPrBody } from '../src/delivery/pr-evidence.js';

const sha = text => createHash('sha256').update(text).digest('hex');
const source = 'original';
const candidate = 'fixed';
const staged = { baselineSha256: sha(source), candidateSha256: sha(candidate) };
const report = {
  state: 'VERIFIED', verified: true, approval: 'RECORDED',
  baseline: { sourceSha256: sha(source), result: {
    state: 'FAIL', violations: [{ code: 'UNEXPECTED_STATUS' }],
    evidence: { bodySha256: sha('200') }
  } },
  candidate: { sourceSha256: sha(candidate), result: {
    state: 'PASS', violations: [], evidence: { bodySha256: sha('201') }
  } }
};

test('produces a verifiable demo evidence artifact', () => {
  const evidence = buildVerifiedPrEvidence({
    report, staged, source, issueKey: 'API-123'
  });
  assert.equal(evidence.candidateSha256, sha(candidate));
  assert.equal(evidence.issueKey, 'API-123');
  assert.match(formatVerifiedPrBody(evidence, 'contractpilot/demo-fix-abc'), /GitHub Actions/);
});
test('cannot publish an UNKNOWN candidate', () => {
  assert.throws(() => buildVerifiedPrEvidence({
    report: { ...report, candidate: { ...report.candidate, result: {
      ...report.candidate.result, state: 'UNKNOWN'
    } } }, staged, source
  }), /VERIFIED_EVIDENCE_REQUIRED/);
});
test('cannot publish a forged candidate source hash', () => {
  assert.throws(() => buildVerifiedPrEvidence({
    report: { ...report, candidate: { ...report.candidate, sourceSha256: sha('wrong') } },
    staged, source
  }), /VERIFIED_EVIDENCE_REQUIRED/);
});
test('cannot publish before recorded approval', () => {
  assert.throws(() => buildVerifiedPrEvidence({
    report: { ...report, approval: 'REQUIRED' }, staged, source
  }), /VERIFIED_EVIDENCE_REQUIRED/);
});
test('rejects untrusted issue references', () => {
  assert.throws(() => buildVerifiedPrEvidence({
    report, staged, source, issueKey: '../ISSUE'
  }), /INVALID_JIRA_KEY/);
});
