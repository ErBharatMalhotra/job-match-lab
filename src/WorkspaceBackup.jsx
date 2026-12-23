import React, { useState } from 'react';
import { backupSummary, createWorkspaceBackup, MAX_BACKUP_BYTES, parseWorkspaceBackup } from './lib/workspace-backup.js';

export default function WorkspaceBackup({ workspace, onRestore }) {
  const [candidate, setCandidate] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const download = () => {
    try {
      const text = createWorkspaceBackup(workspace);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'job-match-lab-workspace.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Private backup prepared for download.');
    } catch (error) { setNotice(error.message); }
  };
  const inspect = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setCandidate(null); setNotice('');
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) { setNotice('Backup exceeds 4 MB.'); return; }
    setBusy(true);
    try { setCandidate(parseWorkspaceBackup(await file.text())); setNotice('Backup ready for review.'); }
    catch (error) { setNotice(error.message || 'The backup could not be read.'); }
    finally { setBusy(false); }
  };
  const summary = candidate && backupSummary(candidate);
  return <section className="workspace-backup" aria-labelledby="backup-title">
    <h3 id="backup-title">Private workspace backup</h3>
    <p className="fine">Download your profile, applications, resumes and practice data as a JSON file. Keep it somewhere private. It is not encrypted or sent to a server.</p>
    <button className="button secondary" onClick={download}>Download workspace backup</button>
    <label className="field-label">Choose backup to review
      <input type="file" accept=".json,application/json" disabled={busy} onChange={inspect}/>
    </label>
    {summary && <div className="notice">
      <p>Backup contains {summary.applications} applications, {summary.resumeVersions} resume versions, {summary.savedSearches} saved searches and {summary.practiceSessions} practice sessions.</p>
      <p>Restoring replaces the current browser workspace. Close other Job Match Lab tabs and download a backup of the current workspace first if needed.</p>
      <button className="button secondary" onClick={() => {
        try { onRestore(candidate); }
        catch (error) { setNotice(error.message); }
      }}>Replace workspace with this backup</button>
      <button className="text-button" onClick={() => setCandidate(null)}>Cancel restore</button>
    </div>}
    <p className="fine" role="status">{busy ? 'Reading backup…' : notice}</p>
  </section>;
}
