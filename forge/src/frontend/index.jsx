import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Heading, Text, Button, Stack, SectionMessage } from '@forge/react';
import { invoke } from '@forge/bridge';

function App() {
  const [issue, setIssue] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true); setError('');
    try { setIssue(await invoke('getCurrentIssue')); }
    catch (e) { setError('Unable to read this Jira issue with current permissions.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  return <Stack space="space.200">
    <Heading size="medium">ContractPilot</Heading>
    <Text>Jira-connected API repair context</Text>
    <Button onClick={load} isDisabled={loading}>{loading ? 'Loading…' : 'Refresh issue'}</Button>
    {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
    {issue && <Stack space="space.100">
      <Text>{issue.issueKey}: {issue.summary}</Text>
      <Text>Status: {issue.status}</Text>
      <Text>{issue.hasDescription ? issue.description : 'No textual description available.'}</Text>
      <SectionMessage appearance="information">
        <Text>This is a read-only context view. No code has been repaired or verified from Jira yet.</Text>
      </SectionMessage>
    </Stack>}
  </Stack>;
}
ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
