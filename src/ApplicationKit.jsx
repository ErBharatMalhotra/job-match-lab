import React, { useState } from 'react';
import { calendarEvent, draftLetter, emptyKit, interviewQuestions, LETTER_TYPES } from './lib/application-kit.js';
import { safeUrl } from './lib/matching.js';
import { applicationMatches, wasSubmitted } from './lib/application-duplicates.js';

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const checklist = ['Verify the original listing and eligibility', 'Review the tailored resume', 'Review the letter and contact details', 'Submit on the employer website'];

export default function ApplicationKit({ job, profile, data, onChange, onBrowse, onResume, storageWarning, saved = {} }) {
  const [type, setType] = useState('Cover letter');
  const [notice, setNotice] = useState('');
  if (!job) return <div className="subpage"><div className="page-intro"><h1>Application kit</h1><p>Choose a role to prepare its application materials.</p></div>
    <button className="button primary" onClick={onBrowse}>Browse jobs</button></div>;
  const kit = { ...emptyKit(), ...data };
  const matches = applicationMatches(job, saved, job.id);
  const alreadySubmitted = wasSubmitted(saved[job.id]);
  const letter = kit.letters[type] || '';
  const update = patch => { onChange({ ...kit, ...patch }); setNotice(''); };
  const saveLetter = text => update({ letters: { ...kit.letters, [type]: text } });
  const exportCalendar = () => {
    const event = calendarEvent(job, kit.date, Number(kit.minutes));
    if (!event) { setNotice('Enter a valid local date and a duration from 5 to 480 minutes.'); return; }
    download('interview.ics', event, 'text/calendar;charset=utf-8');
    setNotice('Calendar file prepared. Open it in your calendar to add the event.');
  };
  return <div className="subpage kit-page">
    <div className="page-intro"><div className="eyebrow">APPLICATION WORKSPACE</div><h1>Application kit</h1>
      <p>Prepare letters, interview notes and next steps for this role.</p></div>
    {alreadySubmitted && <p className="notice">This listing is already marked as applied or later. Check your application history before submitting again.</p>}
    {matches.map(match => <p className="notice" key={match.id}>Possible duplicate · {match.company} · {match.title} · {match.status}
      {' '}({match.certainty}). Check the original listing before applying.</p>)}
    <section className="panel content-panel"><h2>{job.title}</h2><p className="muted">{job.company} · {job.location}</p>
      <a className="button secondary" href={safeUrl(job.url)} target="_blank" rel="noreferrer">View original listing</a>
      <button className="button secondary kit-browse" onClick={onResume}>Tailor resume</button>
      <button className="text-button kit-browse" onClick={onBrowse}>Browse other jobs</button>
    </section>
    {profile.isSample && <p className="notice">Your profile is still a sample. Replace it with your own confirmed experience before using a draft.</p>}
    <div className="kit-grid">
      <section className="panel content-panel"><h2>Letters and emails</h2>
        <p className="muted">Start a draft, replace the placeholders and review it before sending.</p>
        <label className="field-label">Message type<select value={type} onChange={e => { setType(e.target.value); setNotice(''); }}>
          {LETTER_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="field-label">{type} draft<textarea rows="13" value={letter} onChange={e => saveLetter(e.target.value)} placeholder="Start a draft or write your own."/></label>
        <div className="kit-actions">
          {!letter && <button className="button primary" onClick={() => saveLetter(draftLetter(type, job, profile))}>Start draft</button>}
          <button className="button secondary" disabled={!letter.trim()} onClick={() => download('application-message.txt', letter, 'text/plain;charset=utf-8')}>Download text</button>
          <button className="button secondary" disabled={!letter.trim()} onClick={async () => {
            try { await navigator.clipboard.writeText(letter); setNotice('Message copied.'); }
            catch { setNotice('Copy unavailable. Select the draft text or download it.'); }
          }}>Copy</button>
        </div>
      </section>
      <section className="panel content-panel"><h2>Application checklist</h2><p className="muted">Mark each step when you complete it.</p>
        {checklist.map(item => <label className="kit-check" key={item}><input type="checkbox" checked={!!kit.completed[item]}
          onChange={e => update({ completed: { ...kit.completed, [item]: e.target.checked } })}/>{item}</label>)}
        <h3>Interview calendar</h3>
        <label className="field-label">Local interview time<input type="datetime-local" value={kit.date} onChange={e => update({ date: e.target.value })}/></label>
        <label className="field-label">Duration in minutes<input type="number" min="5" max="480" value={kit.minutes} onChange={e => update({ minutes: e.target.value })}/></label>
        <button className="button secondary" onClick={exportCalendar} disabled={!kit.date}>Export calendar event</button>
        <p className="fine">Uses this device’s time zone. Import the file into your calendar for reminders.</p>
      </section>
    </div>
    <section className="panel content-panel"><h2>Interview practice</h2><p className="muted">Prompts use detected skill mentions. Practice with real examples and note what to improve.</p>
      {interviewQuestions(job).map(question => <label className="field-label kit-question" key={question}>{question}
        <textarea rows="2" value={kit.notes[question] || ''} placeholder="Your practice notes"
          onChange={e => update({ notes: { ...kit.notes, [question]: e.target.value } })}/></label>)}
    </section>
    <p className="fine" role="status">{storageWarning ? 'Browser storage is unavailable. Changes may be lost.' : notice || 'Drafts and notes stay in this browser.'}</p>
  </div>;
}
