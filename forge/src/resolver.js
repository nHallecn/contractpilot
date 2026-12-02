import Resolver from '@forge/resolver';
import { fetchContractIssue } from './jira.js';
import { validateIssueKey } from './issue-context.js';

const resolver = new Resolver();
resolver.define('getCurrentIssue', async ({ context }) => {
  // Issue identity comes from trusted Forge UI extension context, not a frontend parameter.
  const key = context?.extension?.issue?.key;
  return fetchContractIssue(validateIssueKey(key));
});
export const handler = resolver.getDefinitions();
