import React, { useState } from 'react';
import { addSubmissionReceipt, compareReceiptResume, MAX_SUBMISSION_RECEIPTS, removeSubmissionReceipt, savedResumeStartingText } from './lib/submission-receipts.js';

export default function SubmissionReceipts({ entry, profile, versions, onUpdate, storageProblem = false }) {
  const [resume, setResume] = useState('');
  const [letter, setLetter] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [removeId, setRemoveId] = useState('');
  const [compareId, setCompareId] = useState('');
  const receipts = entry.submissions || [];
  const startingText = savedResumeStartingText(profile, versions[entry.job.id] || versions.general);
  return <details className="activity-details"><summary>Submitted materials</summary>
    <section className="application-activity" aria-label="Submitted materials">
      <p className="fine">Keep a private text copy of what you actually sent. Review it against the submitted file before confirming. This does not submit an application or change its status.</p>
      {receipts.map(receipt => <details className="activity-details" key={receipt.id}>
        <summary>Receipt · {new Date(receipt.recordedAt).toLocaleString()}</summary>
        <p className="fine">{receipt.listing.title} · {receipt.listing.company} · {receipt.listing.source}</p>
        <h4>Submitted resume text</h4><pre className="receipt-text">{receipt.resume}</pre>
        {receipt.letter && <><h4>Submitted letter text</h4><pre className="receipt-text">{receipt.letter}</pre></>}
        <button type="button" className="button secondary" aria-expanded={compareId === receipt.id}
          onClick={() => setCompareId(compareId === receipt.id ? '' : receipt.id)}>Compare with current saved resume</button>
        {compareId === receipt.id && <ReceiptComparison submitted={receipt.resume} current={startingText}/>}
        {removeId === receipt.id ? <button className="button secondary" onClick={() => {
          onUpdate(old => removeSubmissionReceipt(old, receipt.id)); setRemoveId(''); setNotice('Receipt removed.');
        }}>Confirm removal</button> : <button className="text-button" onClick={() => setRemoveId(receipt.id)}>Remove receipt</button>}
      </details>)}
      {receipts.length < MAX_SUBMISSION_RECEIPTS && <form onSubmit={event => {
        event.preventDefault();
        const draft = { resume, letter, confirmed };
        if (addSubmissionReceipt(entry, draft) === entry) { setNotice('Receipt is empty, duplicated or exceeds the limit.'); return; }
        onUpdate(old => addSubmissionReceipt(old, draft));
        setResume(''); setLetter(''); setConfirmed(false); setNotice('Submission receipt saved locally.');
      }}>
        {startingText && <button type="button" className="button secondary" onClick={() => {
          if (resume.trim() && !window.confirm('Replace the current resume text with the saved starting text?')) return;
          setResume(startingText); setConfirmed(false); setNotice('Starting text loaded. Compare it with the file you sent.');
        }}>Use saved resume as starting text</button>}
        <label className="field-label">Submitted resume text<textarea rows="5" maxLength={50000} value={resume}
          onChange={e => { setResume(e.target.value); setConfirmed(false); }}/></label>
        <label className="field-label">Submitted letter text (optional)<textarea rows="3" maxLength={20000} value={letter}
          onChange={e => { setLetter(e.target.value); setConfirmed(false); }}/></label>
        <label className="kit-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>
          I confirm these are the materials I sent.</label>
        <button className="button secondary" disabled={!confirmed || !resume.trim()}>Save submission receipt</button>
      </form>}
      {receipts.length >= MAX_SUBMISSION_RECEIPTS && <p className="fine">Receipt limit reached. Remove a receipt to add another.</p>}
      <p className="fine" role="status">{notice && storageProblem ? 'Updated in memory only. Resolve the browser storage warning before leaving.' : notice}</p>
    </section>
  </details>;
}

function ReceiptComparison({ submitted, current }) {
  const comparison = compareReceiptResume(submitted, current);
  if (!comparison.available) return <p className="fine">{comparison.reason}</p>;
  return <section aria-label="Resume text comparison">
    <p className="fine">Compares the submitted text with the current saved workspace preview. PDF formatting and letters are outside this comparison. Reordered lines may appear as removed and added.</p>
    <p>{comparison.added} added · {comparison.removed} removed lines</p>
    {comparison.changes.length > 0 && <ul>
      {comparison.changes.map((change, index) => <li key={index}>
        <strong>{change.type === 'added' ? 'Current' : 'Submitted'} line {change.line} · {change.type}</strong>
        <div className="receipt-text">{change.text || '(blank line)'}</div>
      </li>)}
    </ul>}
    {!comparison.changes.length && <p>Text matches line for line.</p>}
  </section>;
}
