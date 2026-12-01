import api, { route } from '@forge/api';
import { normalizeIssue, validateIssueKey } from './issue-context.js';

/**
 * Use the invoking user's permissions; never trust the model input as authorization.
 * Jira REST determines whether the user may read the requested issue.
 */
export async function fetchContractIssue(issueKey) {
  const key = validateIssueKey(issueKey);
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${key}?fields=summary,status,description`,
    { headers: { Accept: 'application/json' } }
  );
  if (!response.ok) {
    if (response.status === 403 || response.status === 404) throw new Error('ISSUE_NOT_ACCESSIBLE');
    throw new Error('JIRA_READ_FAILED');
  }
  return normalizeIssue(await response.json());
}
