import React, { useMemo } from 'react';
import { resumeDraftEvidenceForJob } from './lib/resume-evidence.js';

const statusText = {
  bullet_text: 'A recognized skill name appears in experience text',
  skills_list_only: 'Listed in skills, with no recognized experience-bullet match',
  not_found: 'No recognized match in the skills list or experience bullets'
};
const importanceText = { required: 'Required cue', preferred: 'Preferred cue', optional: 'Optional cue', mentioned: 'Mentioned' };
const draftText = {
  included_original: 'Included unchanged in the current draft',
  edited_draft: 'Appears in edited draft wording · review the claim',
  master_only: 'In master experience only · absent from the current draft',
  none: 'No recognized experience-text match in the current draft'
};

export default function ResumeEvidenceCheck({ job, profile, selected, overrides }) {
  const evidence = useMemo(() => resumeDraftEvidenceForJob(job, profile, { selected, overrides }),
    [job, profile.skills, profile.bullets, selected, overrides]);
  if (!job) return null;
  const counts = evidence.reduce((total, item) => ({ ...total, [item.status]: total[item.status] + 1 }), {
    bullet_text: 0, skills_list_only: 0, not_found: 0
  });
  return <details className="resume-evidence-check">
    <summary>Resume evidence check · {evidence.length} target skills</summary>
    <p className="fine">Matches are computed in this browser from your skills list, master experience and current draft. Edited wording needs your review. Text matches are not proof of proficiency. Your resume text is not sent to a server.</p>
    <p className="fine">Master profile · {counts.bullet_text} found in experience text · {counts.skills_list_only} listed in skills only · {counts.not_found} with no recognized match</p>
    {!evidence.length && <p className="muted">No recognized skills are available for this target job.</p>}
    <div className="resume-evidence-list">{evidence.map(item => <article className="resume-evidence-item" key={item.skill}>
      <div className="section-heading"><h3>{item.skill}</h3><span className="tiny-label">{importanceText[item.importance] || 'Job cue'}</span></div>
      <p className="fine">Master profile · {statusText[item.status]}</p>
      {!!item.bullets.length && <ul>{item.bullets.map((bullet, index) => <li key={item.bulletIndexes[index]}>{bullet}</li>)}</ul>}
      <p className="draft-evidence-status"><strong>Current draft</strong> · {draftText[item.draftStatus]}</p>
      {item.draftBullets.some(bullet => bullet.edited) && <ul>{item.draftBullets.filter(bullet => bullet.edited).map(bullet => <li key={bullet.index}>{bullet.text}</li>)}</ul>}
    </article>)}</div>
    <p className="fine">Review each match yourself. Projects, volunteering, education and other experience may also support a skill.</p>
  </details>;
}
