import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { verifyApprovedProposal } from '../src/verification/approved.js';
import { validateCandidate } from '../src/verification/example-worker.js';
import { buildVerifiedPrEvidence, formatVerifiedPrBody } from '../src/delivery/pr-evidence.js';

const repo = 'nHallecn/contractpilot';
const target = 'examples/repair-lab/src/payment.mjs';
const root = resolve(import.meta.dirname, '..');
function run(cmd, args, cwd = root) {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', timeout: 45000,
    maxBuffer: 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

if (process.env.CONTRACTPILOT_PUBLISH_PR !== 'yes' ||
    process.env.CONTRACTPILOT_APPROVE_EXECUTION !== 'yes' ||
    !/^[a-f0-9]{64}$/.test(process.env.CONTRACTPILOT_APPROVED_CANDIDATE_SHA256 || '')) {
  console.error('Publishing requires both explicit consent flags and the approved candidate digest.');
  process.exit(2);
}
if (!process.env.GH_TOKEN) {
  console.error('A GH_TOKEN with repo PR permissions is required; never put it in the source or Docker container.');
  process.exit(2);
}

let worktree = null;
let stage = null;
try {
  if (run('git', ['rev-parse', '--show-toplevel']) !== root) throw Error('NOT_REPO_ROOT');
  const origin = run('git', ['remote', 'get-url', 'origin']);
  if (!/^((https:\/\/github\.com\/nHallecn\/contractpilot(?:\.git)?)|(git@github\.com:nHallecn\/contractpilot(?:\.git)?))$/.test(origin)) {
    throw Error('UNAUTHORIZED_REMOTE');
  }
  // Publication must originate from the reviewed main branch rather than unrelated work.
  const baselineCommit = run('git', ['rev-parse', 'main']);
  const original = await readFile(join(root, target), 'utf8');
  const mainFixture = execFileSync('git', ['show', `main:${target}`], {
    cwd: root, encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024
  });
  if (mainFixture !== original) throw Error('CHECKOUT_NOT_MAIN_FIXTURE');
  const raw = await readFile(join(root, 'proposal.json'), 'utf8');
  if (raw.length > 100000) throw Error('PROPOSAL_TOO_LARGE');
  const staged = JSON.parse(raw);
  const report = await verifyApprovedProposal({
    source: original, staged,
    approvedCandidateSha256: process.env.CONTRACTPILOT_APPROVED_CANDIDATE_SHA256,
    verifier: validateCandidate
  });
  if (!report.verified) throw Error('INDEPENDENT_VERIFICATION_FAILED');

  const issueKey = process.env.CONTRACTPILOT_JIRA_ISSUE_KEY || null;
  const evidence = buildVerifiedPrEvidence({ report, staged, source: original, issueKey });
  const branch = `contractpilot/demo-fix-${evidence.candidateSha256.slice(0, 12)}-${randomBytes(4).toString('hex')}`;
  stage = await mkdtemp(join(tmpdir(), 'contractpilot-pr-'));
  worktree = join(stage, 'worktree');
  run('git', ['worktree', 'add', '--detach', worktree, baselineCommit]);
  run('git', ['switch', '-c', branch], worktree);
  await writeFile(join(worktree, target), staged.candidate);
  const evidenceDir = join(worktree, 'docs', 'evidence');
  await mkdir(evidenceDir, { recursive: true });
  const evidencePath = `docs/evidence/demo-${evidence.candidateSha256.slice(0, 12)}.json`;
  await writeFile(join(worktree, evidencePath), JSON.stringify(evidence, null, 2) + '\n');
  run('git', ['add', '--', target, evidencePath], worktree);
  run('git', ['commit', '-m', 'fix: restore example payment response contract'], worktree);
  run('git', ['push', 'origin', `HEAD:refs/heads/${branch}`], worktree);
  const url = run('gh', ['pr', 'create', '--repo', repo, '--base', 'main', '--head', branch,
    '--title', 'fix: independently verified payment demo API contract',
    '--body', formatVerifiedPrBody(evidence, branch)]);
  console.log(JSON.stringify({ state: 'PR_OPENED', url, branch,
    candidateSha256: evidence.candidateSha256, verification: 'PASS', merge: 'REQUIRES_HUMAN_REVIEW' }));
} catch (error) {
  // Avoid printing provider credentials, GitHub tokens, or untrusted child-process stderr.
  console.error('PR publishing failed:', error?.code || 'PUBLISH_FAILED');
  process.exitCode = 1;
} finally {
  if (worktree) {
    try { run('git', ['worktree', 'remove', '--force', worktree]); }
    catch { /* Leave a recoverable worktree when Git refuses cleanup. */ }
  }
  if (stage) await rm(stage, { recursive: true, force: true });
}
