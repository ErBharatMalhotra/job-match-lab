import React, { useMemo, useState } from 'react';
import { TASK_ROLES, taskFocusEvidence } from './lib/task-focus.js';
import { safeUrl } from './lib/matching.js';

export default function TaskFocus({ jobs, profile, now }) {
  const [chosenRole, setRoleId] = useState('');
  const [assumption, setAssumption] = useState(0);
  const [allMentions, setAllMentions] = useState(false);
  const results = useMemo(() => TASK_ROLES.map(role => taskFocusEvidence(jobs, profile, role.id, now,
    allMentions ? 'mentions' : 'explicit')), [jobs, profile, now, allMentions]);
  const supportedOptions = result => result.tasks.reduce((n, task) => n + task.options.length, 0);
  const best = [...results].sort((a, b) => supportedOptions(b) - supportedOptions(a) || b.listings - a.listings)[0];
  const roleId = chosenRole || best.role.id;
  const result = results.find(item => item.role.id === roleId) || best;
  const { role, tasks, listings } = result;
  const focus = tasks[1 - assumption];
  return <details className="task-focus">
    <summary>Explore a career task with AI assumptions</summary>
    <p>Choose a role and imagine AI helps with one task. Compare skills to practise for the other task. These are learning ideas, not predictions about job loss.</p>
    <label className="field-label">Example role
      <select value={roleId} onChange={event => { setRoleId(event.target.value); setAssumption(0); }}>
        {results.map(item => <option key={item.role.id} value={item.role.id}>{item.role.title} · {item.listings} listings</option>)}
      </select>
    </label>
    <p className="fine">Task examples adapted from <a href={'https://www.onetonline.org/link/details/' + role.code}
      target="_blank" rel="noreferrer">O*NET occupational information · {role.code}</a>. Task-to-skill links are editorial examples.</p>
    <label className="field-label">Imagine AI helps with
      <select value={assumption} onChange={event => setAssumption(Number(event.target.value))}>
        {tasks.map((task, index) => <option key={task.id} value={index}>{task.label}</option>)}
      </select>
    </label>
    <p role="status"><strong>Practise for · {focus.label}</strong></p>
    <p className="fine">{listings} recent, location-supported listings match the example role title and have detected skills. Titles are only an approximate role match.</p>
    <label className="kit-check"><input type="checkbox" checked={allMentions} onChange={event => setAllMentions(event.target.checked)}/>
      Include all skill mentions</label>
    <p className="fine">{allMentions ? 'Includes mentions that may be duties, examples or unrelated context.' :
      'Showing only detected required or preferred cues. These labels can be wrong. Check the original listing.'}</p>
    {listings < 5 && <p className="notice">Very little matching data is available for this role and country. Treat the counts as examples only.</p>}
    {focus.options.length ? <ul>{focus.options.map(option => <li key={option.skill}>
      <strong>{option.skill}</strong> · mentioned in {option.matches.length} of these listings
      <p className="fine">Detected cues · {option.cues.required} required · {option.cues.preferred} preferred ·
        {' '}{option.cues.optional} optional · {option.cues.mentioned} mentioned · {option.cues.unknown} unclear</p>
      <details><summary>Inspect listings</summary><ul>{option.matches.slice(0, 5).map(job => <li key={job.id}>
        {safeUrl(job.url) ? <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a> : job.title}
        {' '}· {job.source} · {job.skillEvidence?.[option.skill] || 'unclear cue'}</li>)}</ul>
        {option.matches.length > 5 && <p className="fine">Showing 5 of {option.matches.length} listings.</p>}</details>
    </li>)}</ul> : <p>No additional mapped skills with matching evidence were found for this task. Try another role or include all mentions.</p>}
    <p className="fine">A skill mention does not prove task proficiency. AI assistance is your assumption and does not count as a skill you have learned.</p>
    <p className="fine">This page includes adapted information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. O*NET® is a trademark of USDOL/ETA. Job Match Lab modified this information. USDOL/ETA has not approved, endorsed, or tested these modifications.</p>
  </details>;
}
