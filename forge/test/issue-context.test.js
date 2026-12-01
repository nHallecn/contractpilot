import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeIssue, validateIssueKey } from '../src/issue-context.js';

test('validates issue keys', () => {
  assert.equal(validateIssueKey('api-123'), 'API-123');
  assert.throws(() => validateIssueKey('../API-123'), /INVALID_ISSUE_KEY/);
});
test('normalizes nested Atlassian Document Format text', () => {
  const issue = {
    key: 'API-123', fields: {
      summary: 'Payment regression', status: { name: 'In Progress' },
      description: { type: 'doc', content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'POST /payments returns 200' }] }
      ] }
    }
  };
  const result = normalizeIssue(issue);
  assert.equal(result.description, 'POST /payments returns 200');
  assert.equal(result.workflowState, 'CONTEXT_ONLY');
});
test('truncates descriptions to avoid unbounded model context', () => {
  const issue = { key: 'API-5', fields: { summary: 'S', description: {
    type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x'.repeat(8000) }] }]
  } } };
  assert.equal(normalizeIssue(issue).description.length, 3000);
});
test('rejects incomplete issue data', () => {
  assert.throws(() => normalizeIssue({ key: 'API-5' }), /INVALID_ISSUE_FIELDS/);
});
