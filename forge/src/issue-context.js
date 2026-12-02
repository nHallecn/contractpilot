/** Data minimization for both Jira issue panel and Rovo action. */
export function normalizeIssue(issue) {
  if (!issue || !/^[A-Z][A-Z0-9_]*-\d+$/i.test(String(issue.key || ''))) {
    throw new Error('INVALID_ISSUE_RESPONSE');
  }
  const fields = issue.fields;
  if (!fields || typeof fields.summary !== 'string') throw new Error('INVALID_ISSUE_FIELDS');
  const content = [];
  function visit(node, depth = 0) {
    if (depth > 12 || content.join('').length > 3000) return;
    if (Array.isArray(node)) { for (const n of node) visit(n, depth + 1); return; }
    if (!node || typeof node !== 'object') return;
    if (node.type === 'text' && typeof node.text === 'string') content.push(node.text.slice(0, 3000));
    if (Array.isArray(node.content)) visit(node.content, depth + 1);
  }
  visit(fields.description);
  const description = content.join(' ').slice(0, 3000);
  return {
    issueKey: issue.key,
    summary: fields.summary.slice(0, 300),
    status: typeof fields.status?.name === 'string' ? fields.status.name.slice(0, 100) : 'Unknown',
    description,
    hasDescription: description.trim().length > 0,
    workflowState: 'CONTEXT_ONLY',
    limitations: 'No repository execution, API contract testing, AI repair, or PR creation has been performed.'
  };
}
export function validateIssueKey(key) {
  if (typeof key !== 'string' || !/^[A-Z][A-Z0-9_]{0,19}-[1-9]\d{0,9}$/i.test(key)) {
    throw new Error('INVALID_ISSUE_KEY');
  }
  return key.toUpperCase();
}
