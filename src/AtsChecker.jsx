import React, { useMemo, useState } from 'react';
import { analyzeAts, appendConfirmedSkill, applyLineSuggestion } from './lib/ats-check.js';
import { readResume } from './lib/resume-import.js';

export default function AtsChecker({ profile, jobs, initialJobId, initialResume = '' }) {
  const [resume, setResume] = useState(initialResume);
  const [description, setDescription] = useState('');
  const [jobId, setJobId] = useState(initialJobId || '');
  const [search, setSearch] = useState('');
  const [baseline, setBaseline] = useState(null);
  const [confirmed, setConfirmed] = useState([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const job = jobs.find(item => item.id === jobId) || null;
  const candidates = useMemo(() => search.trim() ? jobs.filter(item =>
    (item.title + ' ' + item.company).toLowerCase().includes(search.toLowerCase().trim())).slice(0, 30) : [], [jobs, search]);
  const report = useMemo(() => baseline ? analyzeAts({ resume, description, job, confirmed }) : null,
    [baseline, resume, description, job, confirmed]);
  const changeTarget = id => { setJobId(id); setBaseline(null); setConfirmed([]); setNotice(''); };
  const upload = async event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    setBusy(true); setNotice('');
    try { setResume((await readResume(file)).slice(0, 100000)); setBaseline(null); setNotice('Resume read locally. Review the extracted text.'); }
    catch (error) { setNotice(error.message || 'Could not read this file.'); }
    finally { setBusy(false); }
  };
  const useProfile = () => {
    setResume([profile.name, profile.headline, profile.contact, 'Experience', ...(profile.bullets || []),
      'Skills', ...(profile.skills || []), profile.education && 'Education', profile.education].filter(Boolean).join('\n'));
    setBaseline(null); setNotice(profile.isSample ? 'Sample profile loaded. Replace sample details before using it.' : 'Profile draft loaded.');
  };
  const analyze = () => {
    setConfirmed([]);
    setBaseline({ score:analyzeAts({ resume, description, job }).score });
    setNotice('Baseline calculated. Edit the resume to compare changes.');
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([resume], { type:'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'reviewed-resume.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="subpage ats-page">
    <div className="page-intro"><div className="eyebrow">APPLICATION MATERIALS</div><h1>ATS checker</h1>
      <p>Compare a resume with a job description and review evidence-based improvements.</p></div>
    <p className="notice">This local estimate measures recognized skill coverage. Employer systems use different rules. It does not predict screening or hiring decisions.</p>
    <div className="sim-grid">
      <section className="panel content-panel">
        <h2>Resume</h2>
        <label className="field-label">Import PDF, DOCX or TXT<input type="file" accept=".pdf,.docx,.txt" onChange={upload} disabled={busy}/></label>
        <button className="button secondary" onClick={useProfile}>Use profile draft</button>
        {profile.isSample && <p className="fine">Your current profile contains sample information.</p>}
        <label className="field-label">Resume text<textarea rows="14" maxLength={100000} value={resume}
          onChange={event => setResume(event.target.value)} placeholder="Paste or edit your resume text here."/></label>
        <button className="button secondary" disabled={!resume.trim()} onClick={download}>Download text</button>
      </section>
      <section className="panel content-panel">
        <h2>Target job</h2>
        <label className="field-label">Find indexed job<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search title or company"/></label>
        {search.trim() && <label className="field-label">Matching jobs<select value={jobId} onChange={event => changeTarget(event.target.value)}>
          <option value="">Use pasted description</option>
          {job && !candidates.some(item => item.id === job.id) && <option value={job.id}>{job.title} · {job.company}</option>}
          {candidates.map(item => <option key={item.id} value={item.id}>{item.title} · {item.company}</option>)}
        </select></label>}
        {job ? <><p>{job.title} · {job.company}</p><button className="button secondary" onClick={() => changeTarget('')}>Use pasted description</button></> :
          <label className="field-label">Job description<textarea rows="12" maxLength={30000} value={description} onChange={event => {
            setDescription(event.target.value); setBaseline(null); setConfirmed([]);
          }} placeholder="Paste the requirements and preferred skills from the listing."/></label>}
        <button className="button primary" disabled={!resume.trim() || (!job && !description.trim())} onClick={analyze}>Analyze resume</button>
      </section>
    </div>
    {report && <section className="panel content-panel ats-results">
      <h2>Coverage review</h2>
      <div className="practice-meta"><b>Current · {report.score === null ? 'Unavailable' : report.score + '%'}</b>
        <span>Baseline · {baseline.score === null ? 'Unavailable' : baseline.score + '%'}
          {baseline.score !== null && report.score !== null ? ' · Change ' + (report.score - baseline.score > 0 ? '+' : '') + (report.score - baseline.score) + ' points' : ''}</span></div>
      <p className="fine">Required cues weigh 3, preferred 2 and other mentions 1. Optional cues are excluded. Explicit learning goals and denials do not count as resume matches. Review the original requirements.</p>
      {!report.rows.length && <p className="notice">No supported skills detected. Add the relevant requirements to the description.</p>}
      <div className="company-stage-list">{report.checks.map(check => <span className="button secondary" key={check.label}>{check.pass ? '✓' : 'Review'} · {check.label}</span>)}</div>
      <h3>Skill evidence</h3>
      {report.rows.map(row => <div className="practice-history" key={row.skill}>
        <span><b>{row.skill}</b> · {row.kind} · {row.present ? 'Found in text' : 'Missing from text'}</span>
        {row.excerpt && <span className="fine">Text evidence · {row.excerpt}</span>}
          {row.qualifiedOnly && <span className="fine">Mentioned as a learning goal or in a denial · excluded from coverage. Review the wording.</span>}
        {!row.present && <div className="ats-confirm">
          <label><input type="checkbox" checked={confirmed.includes(row.skill)} onChange={event => setConfirmed(old =>
            event.target.checked ? [...old, row.skill] : old.filter(skill => skill !== row.skill))}/> I have this skill</label>
          <button className="button secondary" disabled={!confirmed.includes(row.skill)} onClick={() => {
            setResume(old => appendConfirmedSkill(old, row.skill, confirmed)); setNotice('Confirmed skill added to the draft. Review its placement.');
          }}>Add to draft</button>
        </div>}
      </div>)}
      {!!report.edits.length && <><h3>Wording suggestions</h3>
        {report.edits.map(edit => <div className="practice-history" key={edit.index}>
          <span>{edit.suggestion}</span><button className="button secondary" onClick={() => setResume(old => applyLineSuggestion(old, edit))}>Apply wording</button>
        </div>)}</>}
      <p className="fine">Suggestions preserve the supplied facts. Add experience only when you can support it.</p>
    </section>}
    <p role="status" className="fine">{notice || 'Resume and job text stay in this page’s memory and are cleared when you leave.'}</p>
  </div>;
}
