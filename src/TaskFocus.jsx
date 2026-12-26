import React, { useMemo, useState } from 'react';
import { TASK_ROLES, taskFocusEvidence } from './lib/task-focus.js';
import { safeUrl } from './lib/matching.js';

export default function TaskFocus({ jobs, profile, now }) {
  const [roleId, setRoleId] = useState('bi');
  const [assumption, setAssumption] = useState(0);
  const result = useMemo(() => taskFocusEvidence(jobs, profile, roleId, now), [jobs, profile, roleId, now]);
  const { role, tasks, listings } = result;
  const focus = tasks[1 - assumption];
  return <details className="task-focus">
    <summary>Explore a career task with AI assumptions</summary>
    <p>Choose a role and imagine AI helps with one task. Compare skills to practise for the other task. These are learning ideas, not predictions about job loss.</p>
    <label className="field-label">Example role
      <select value={roleId} onChange={event => { setRoleId(event.target.value); setAssumption(0); }}>
        {TASK_ROLES.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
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
    {listings < 5 && <p className="notice">Very little matching data is available for this role and country. Treat the counts as examples only.</p>}
    {focus.options.length ? <ul>{focus.options.map(option => <li key={option.skill}>
      <strong>{option.skill}</strong> · mentioned in {option.matches.length} of these listings
      <details><summary>Inspect listings</summary><ul>{option.matches.slice(0, 5).map(job => <li key={job.id}>
        {safeUrl(job.url) ? <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a> : job.title}
        {' '}· {job.source}</li>)}</ul></details>
    </li>)}</ul> : <p>No additional mapped skills with matching listings were found for this task.</p>}
    <p className="fine">A skill mention does not prove task proficiency. AI assistance is your assumption and does not count as a skill you have learned.</p>
    <p className="fine">This page includes adapted information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. O*NET® is a trademark of USDOL/ETA. Job Match Lab modified this information. USDOL/ETA has not approved, endorsed, or tested these modifications.</p>
  </details>;
}
