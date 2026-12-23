import React from 'react';
import { safeUrl } from './lib/matching.js';

export default function SkillGapActions({ action, onPreview, onPractice, skills }) {
  return <section className="panel content-panel unlocked">
    <div className="eyebrow">PARTIAL PROGRESS</div><h2>Next skill actions</h2>
    <p className="fine">{action.partial.length} postings improved but still have detected gaps. Counts use the selected country and cue basis.</p>
    {action.partial.slice(0, 5).map(({ job, before, remaining }) => <div className="practice-history" key={job.id}>
      <div className="grow"><b>{job.title} · {job.company}</b><p className="fine">Missing cues {before.length} → {remaining.length} · Still missing {remaining.join(', ')}</p></div>
      <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">Source listing ↗</a>
    </div>)}
    {action.partial.length > 5 && <p className="fine">Showing 5 of {action.partial.length} partially improved postings.</p>}
    {!!action.recommendations.length && <><h3>Try one more skill</h3>
      <p className="fine">Ranked by postings that one additional skill would fully cover, then by remaining mentions. Counts can overlap.</p>
      {action.recommendations.slice(0, 5).map(item => <div className="practice-history" key={item.skill}>
        <div className="grow"><b>{item.skill}</b><p className="fine">{item.completes} complete with this skill · {item.postings} still mention it</p></div>
        <div className="detail-actions"><button className="button secondary" onClick={() => onPreview(item.skill)}>Preview {item.skill}</button>
          {item.taskId && <button className="button secondary" onClick={() => onPractice(item.taskId, skills)}>Practice {item.skill}</button>}</div>
      </div>)}
      {action.recommendations.length > 5 && <p className="fine">Showing 5 of {action.recommendations.length} remaining skills.</p>}
      <p className="fine">Practice links appear for skills with a matching lab exercise.</p>
    </>}
    {!action.partial.length && <p className="muted">{skills.length ? 'No partially improved postings in this scenario.' : 'Select a hypothetical skill to inspect partial progress.'}</p>}
  </section>;
}
