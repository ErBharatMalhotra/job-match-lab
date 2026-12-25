import React, { useState } from 'react';
import { addApplicationNote, followUpState, removeApplicationNote, updateApplicationDetails, validDay } from './lib/application-activity.js';

export default function ApplicationActivity({ entry, onUpdate, today, storageProblem = false }) {
  const [details, setDetails] = useState(() => ({
    date: entry?.followUp?.date || '', action: entry?.followUp?.action || '',
    name: entry?.contact?.name || '', email: entry?.contact?.email || ''
  }));
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  if (!entry) return null;
  const change = (key, value) => setDetails(old => ({ ...old, [key]: value }));
  const save = e => {
    e.preventDefault();
    if (!validDay(details.date)) { setNotice('Enter a valid follow-up date.'); return; }
    onUpdate(old => updateApplicationDetails(old, details));
    setNotice('Application details saved.');
  };
  const addNote = e => {
    e.preventDefault();
    if (!note.trim() || note.trim().length > 1000) return;
    onUpdate(old => addApplicationNote(old, note));
    setNote(''); setNotice('Activity note added.');
  };
  const state = followUpState(entry, today);
  return <section className="application-activity" aria-label="Application activity">
    <h3>Follow-up and contact</h3>
    {state !== 'none' && <p className="fine">Follow-up {state === 'today' ? 'due today' : state} · {entry.followUp.date}</p>}
    <form onSubmit={save} className="activity-form">
      <label className="field-label">Follow-up date<input type="date" value={details.date} onChange={e => change('date', e.target.value)}/></label>
      <label className="field-label">Next action<input maxLength="300" value={details.action} onChange={e => change('action', e.target.value)} placeholder="Follow up on application"/></label>
      <label className="field-label">Contact name<input maxLength="120" value={details.name} onChange={e => change('name', e.target.value)}/></label>
      <label className="field-label">Contact email<input type="email" maxLength="254" value={details.email} onChange={e => change('email', e.target.value)}/></label>
      <button className="button secondary" type="submit">Save details</button>
    </form>
    <h3>Activity timeline</h3>
    <p className="fine">Status changes and follow-up edits appear here. Notes stay in this browser.</p>
    <form onSubmit={addNote}>
      <label className="field-label">Activity note<textarea rows="2" maxLength="1000" value={note} onChange={e => setNote(e.target.value)} placeholder="Add an interview or conversation note"/></label>
      <button className="button secondary" type="submit" disabled={!note.trim()}>Add note</button>
    </form>
    {!(entry.activity || []).length && <p className="muted">No activity recorded yet.</p>}
    <ol className="activity-list">{[...(entry.activity || [])].reverse().map(item => <li key={item.id}>
      <b>{item.type === 'status' ? 'Status · ' : ''}{item.text}</b>
      <span className="fine">{new Date(item.at).toLocaleString()}</span>
      {item.type === 'note' && <button type="button" className="text-button" onClick={() => {
        onUpdate(old => removeApplicationNote(old, item.id)); setNotice('Note removed.');
      }}>Remove note</button>}
    </li>)}</ol>
    <p className="fine" role="status">{notice && storageProblem ? 'Updated in memory only. Resolve the browser storage warning before leaving.' : notice}</p>
  </section>;
}
