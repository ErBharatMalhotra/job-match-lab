import React from 'react';
import { guidedTask } from './lib/guided-practice.js';

export default function GuidedPractice({ id, store, setStore, onBack, onSimulate }) {
  const task = guidedTask(id);
  if (!task) return <button className="button secondary" onClick={onBack}>Back to skill simulator</button>;
  const draft = store.guidedDrafts?.[id] || { text:'', reviewed:[] };
  const update = change => setStore(old => ({ ...old, guidedDrafts:{ ...old.guidedDrafts,
    [id]:change(old.guidedDrafts?.[id] || { text:'', reviewed:[] }) } }));
  return <section className="panel content-panel">
    <button className="button secondary" onClick={onBack}>Back to skill simulator</button>
    <div className="eyebrow">SELF-REVIEW · {task.skill}</div><h2>{task.title}</h2><p>{task.prompt}</p>
    <label className="field-label">Your approach<textarea rows="8" maxLength={12000} value={draft.text}
      onChange={e => { const text = e.target.value; update(old => ({ ...old, text, reviewed:[] })); }}/></label>
    <fieldset className="practice-options"><legend>Review your approach</legend>
      {task.checklist.map((item, index) => <label key={item}><input type="checkbox" disabled={!draft.text.trim()}
        checked={draft.reviewed.includes(index)} onChange={e => { const checked = e.target.checked; update(old => ({ ...old,
          reviewed:checked ? [...old.reviewed, index] : old.reviewed.filter(i => i !== index) })); }}/>{item}</label>)}
    </fieldset>
    <p className="fine">Self-review only. Your draft stays in this browser and does not confirm a professional skill.</p>
    <button className="button primary" onClick={() => onSimulate([task.skill])}>Simulate {task.skill} in jobs</button>
  </section>;
}
