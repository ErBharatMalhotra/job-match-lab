import React from 'react';
import { resumeEvidenceForJob } from './lib/resume-evidence.js';

const statusText = {
  bullet_text: 'A recognized skill name appears in experience text',
  skills_list_only: 'Listed in skills, with no recognized experience-bullet match',
  not_found: 'No recognized match in the skills list or experience bullets'
};
const importanceText = { required: 'Required cue', preferred: 'Preferred cue', optional: 'Optional cue', mentioned: 'Mentioned' };

export default function ResumeEvidenceCheck({ job, profile }) {
  if (!job) return null;
  const evidence = resumeEvidenceForJob(job, profile);
  const counts = evidence.reduce((total, item) => ({ ...total, [item.status]: total[item.status] + 1 }), {
    bullet_text: 0, skills_list_only: 0, not_found: 0
  });
  return <details className="resume-evidence-check">
    <summary>Resume evidence check · {evidence.length} target skills</summary>
    <p className="fine">Matches are computed in this browser from recognized skill names in your skills list and experience bullets. They are text matches, not proof of proficiency. Your resume text is not sent to a server.</p>
    <p className="fine">{counts.bullet_text} found in experience text · {counts.skills_list_only} listed in skills only · {counts.not_found} with no recognized match</p>
    {!evidence.length && <p className="muted">No recognized skills are available for this target job.</p>}
    <div className="resume-evidence-list">{evidence.map(item => <article className="resume-evidence-item" key={item.skill}>
      <div className="section-heading"><h3>{item.skill}</h3><span className="tiny-label">{importanceText[item.importance] || 'Job cue'}</span></div>
      <p className="fine">{statusText[item.status]}</p>
      {!!item.bullets.length && <ul>{item.bullets.map((bullet, index) => <li key={item.bulletIndexes[index]}>{bullet}</li>)}</ul>}
    </article>)}</div>
    <p className="fine">Review each match yourself. Projects, volunteering, education and other experience may also support a skill.</p>
  </details>;
}
