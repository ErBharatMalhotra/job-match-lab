import React, { useState } from 'react';
import { parseResumeProfile } from './lib/resume-profile.js';
import { readResume } from './lib/resume-import.js';
import { COUNTRIES } from './lib/scenarios.js';

export default function ResumeProfileImport({ onApply, currentProfile }) {
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const read = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPreview(null);
    setBusy(true);
    setStatus('Reading locally…');
    try {
      const text = await readResume(file);
      const parsed = parseResumeProfile(text);
      if (!parsed.name && !parsed.headline && !parsed.contact && !parsed.education && !parsed.bullets.length && !parsed.skills.length) {
        setStatus('No recognizable profile fields found. Try a text-based PDF, DOCX or TXT file.');
      } else {
        setPreview({ ...parsed, skillOptions: [...parsed.skills], replaceSkills: !!parsed.skills.length,
          replaceBullets: !!parsed.bullets.length, listMode: currentProfile?.isSample ? 'replace' : 'merge', excludedFields: [] });
        setStatus('Imported locally. Review the detected profile before applying.');
      }
    } catch (error) {
      setStatus(error.message || 'Could not read this file.');
    } finally { setBusy(false); }
  };
  const update = (key, value) => setPreview(old => ({ ...old, [key]: value }));
  const toggleSkill = skill => update('skills', preview.skills.includes(skill)
    ? preview.skills.filter(item => item !== skill) : [...preview.skills, skill]);
  return <div className="resume-import-panel">
    <label className="field-label">Import resume locally
      <input type="file" accept=".pdf,.docx,.txt" onChange={read} disabled={busy}/>
    </label>
    <p className="fine">Upload your resume or LinkedIn Save to PDF export. Files stay in this browser.</p>
    <p className="fine" role="status" aria-atomic="true">{status}</p>
    {preview && <section className="import-review" aria-label="Review imported profile">
      <h3>Review imported profile</h3>
      <p className="fine">Review detected values before applying. Unchecked fields stay unchanged. Check suggested skills before applying.</p>
      {[['name', 'Detected name'], ['headline', 'Detected headline'], ['contact', 'Detected contact'], ['education', 'Detected education']].map(([key, label]) =>
        preview[key] && <div key={key}><label className="field-label">{label}
          <input value={preview[key]} onChange={event => update(key, event.target.value)}/>
        </label><label className="kit-check"><input type="checkbox" checked={!preview.excludedFields.includes(key)}
          onChange={event => update('excludedFields', event.target.checked ? preview.excludedFields.filter(k => k !== key) : [...preview.excludedFields, key])}/>
          Use this value{currentProfile?.[key] && currentProfile[key] !== preview[key] ? ' instead of the current value' : ''}</label>
          {currentProfile?.[key] && currentProfile[key] !== preview[key] && <p className="fine">Current value · {currentProfile[key]}</p>}</div>)}
      {preview.country && <div><label className="field-label">Detected country
        <select value={preview.country} onChange={event => update('country', event.target.value)}>{COUNTRIES.map(country => <option key={country}>{country}</option>)}</select>
      </label><label className="kit-check"><input type="checkbox" checked={!preview.excludedFields.includes('country')}
        onChange={event => update('excludedFields', event.target.checked ? preview.excludedFields.filter(k => k !== 'country') : [...preview.excludedFields, 'country'])}/>
        Use detected country</label></div>}
      {!currentProfile?.isSample && <fieldset className="import-skills"><legend>Skills and experience</legend>
        <label className="kit-check"><input type="radio" name="import-list-mode" checked={preview.listMode === 'merge'}
          onChange={() => update('listMode', 'merge')}/> Add to existing lists</label>
        <label className="kit-check"><input type="radio" name="import-list-mode" checked={preview.listMode === 'replace'}
          onChange={() => update('listMode', 'replace')}/> Replace detected lists</label>
        <p className="fine">{preview.listMode === 'merge' ? 'Existing entries are preserved and duplicates are skipped.' :
          'Detected skills and experience will replace their existing lists. Removing all suggestions can clear a list.'}</p>
      </fieldset>}
      {!!preview.skillOptions.length && <fieldset className="import-skills"><legend>Suggested skills</legend>
        <div className="skill-picker">{preview.skillOptions.map(skill => <button type="button" key={skill}
          aria-pressed={preview.skills.includes(skill)} className={'skill-chip '+(preview.skills.includes(skill) ? 'active' : '')} onClick={() => toggleSkill(skill)}>{skill} {preview.skills.includes(skill) ? '×' : '+'}</button>)}</div>
      </fieldset>}
      {!!preview.bullets.length && <label className="field-label">Detected experience
        <textarea rows="5" value={preview.bullets.join('\n')}
          onChange={event => update('bullets', event.target.value.split('\n'))}/>
      </label>}
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={() => { setPreview(null); setStatus('Import cancelled.'); }}>Cancel import</button>
        <button type="button" className="button primary" onClick={() => {
          const values = { ...preview, bullets: preview.bullets.map(line => line.trim()).filter(Boolean) };
          for (const key of preview.excludedFields) values[key] = '';
          onApply(values);
          setPreview(null); setStatus('Profile imported locally.');
        }}>Apply imported profile</button>
      </div>
    </section>}
  </div>;
}
