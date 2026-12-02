import { fetchContractIssue } from './jira.js';
import { validateIssueKey } from './issue-context.js';

export async function inspectIssue(payload) {
  // The Rovo input is a locator only, NOT proof of permission.
  // api.asUser().requestJira enforces Jira access for the invoking user.
  const requestedKey = payload?.issueKey;
  const contextualKey = payload?.context?.jira?.issueKey;
  const key = validateIssueKey(typeof requestedKey === 'string' ? requestedKey : contextualKey);
  return fetchContractIssue(key);
}
