import { createHash } from 'node:crypto';

const sha256 = text => createHash('sha256').update(text).digest('hex');

/**
 * Build immutable, reviewable PR metadata only after independent verification.
 * The caller cannot substitute a PASS claim without the host verifier accepting
 * the exact source/candidate digests.
 */
export function buildVerifiedPrEvidence({ report, staged, source, issueKey = null }) {
  if (typeof source !== 'string' || !staged || !report ||
      staged.baselineSha256 !== sha256(source) ||
      report.state !== 'VERIFIED' || report.verified !== true ||
      report.approval !== 'RECORDED' ||
      report.baseline?.sourceSha256 !== staged.baselineSha256 ||
      report.candidate?.sourceSha256 !== staged.candidateSha256 ||
      report.baseline?.result?.state !== 'FAIL' ||
      !report.baseline.result.violations?.some(v => v.code === 'UNEXPECTED_STATUS') ||
      report.candidate?.result?.state !== 'PASS' ||
      !Array.isArray(report.candidate.result.violations) ||
      report.candidate.result.violations.length !== 0 ||
      !/^[a-f0-9]{64}$/.test(report.candidate.result.evidence?.bodySha256 || '')) {
    throw new Error('VERIFIED_EVIDENCE_REQUIRED');
  }
  if (issueKey !== null && !/^[A-Z][A-Z0-9_]{0,19}-[1-9]\d{0,9}$/.test(issueKey)) {
    throw new Error('INVALID_JIRA_KEY');
  }
  return {
    schemaVersion: 1,
    source: 'contractpilot-approved-demo',
    target: 'examples/repair-lab/src/payment.mjs',
    issueKey,
    baselineSha256: staged.baselineSha256,
    candidateSha256: staged.candidateSha256,
    baseline: report.baseline.result,
    candidate: report.candidate.result,
    claim: 'Verified only against the checked-in demo payment contract and restricted Docker oracle.',
    limitations: 'Model origin, real-world repair success, and Atlassian deployment are not established by this artifact.'
  };
}

export function formatVerifiedPrBody(evidence, branch) {
  if (!evidence || evidence.source !== 'contractpilot-approved-demo' ||
      !/^[a-zA-Z0-9/_-]+$/.test(branch)) throw new Error('INVALID_PR_BODY_REQUEST');
  return [
    '## ContractPilot — approved demonstration repair',
    '',
    evidence.issueKey ? `Jira issue reference: ${evidence.issueKey}` : 'Jira issue reference: none supplied',
    '',
    '- The payment API change was reviewed and approved by exact SHA-256.',
    '- The original behavior failed the independent OpenAPI contract oracle.',
    '- The approved candidate passed the same oracle in a restricted example Docker worker.',
    '- GitHub Actions on this pull request must still pass before merge.',
    '',
    `Baseline SHA-256: \`${evidence.baselineSha256}\``,
    `Candidate SHA-256: \`${evidence.candidateSha256}\``,
    '',
    'Evidence: see the JSON file committed under docs/evidence/.',
    '',
    '**Scope:** trusted demonstration fixture only. No production-safe arbitrary repository execution or autonomous merge.'
  ].join('\n');
}
