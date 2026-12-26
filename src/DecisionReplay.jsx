import React, { useMemo } from 'react';
import { compareDecisionReplay, createDecisionReplay } from './lib/decision-replay.js';

export default function DecisionReplay({ result, profile, settings, now, snapshot, ready, onSave, onClear }) {
  const current = useMemo(() => profile.isSample || !ready ? null : createDecisionReplay(result, profile, settings, now),
    [result, profile, settings, now, ready]);
  const comparison = snapshot && current ? compareDecisionReplay(snapshot, current) : null;
  return <section className="panel content-panel" aria-label="Decision replay">
    <h2>Decision replay</h2>
    <p className="fine">Save a local snapshot of covered listing IDs and assumptions, then compare it with the current plan. Changes may reflect a different scope or index refresh.</p>
    <div className="decision-actions">
      <button className="button secondary" disabled={!current} onClick={() => onSave(current)}>{snapshot ? 'Replace replay snapshot' : 'Save replay snapshot'}</button>
      {snapshot && <button className="text-button" onClick={onClear}>Remove snapshot</button>}
    </div>
    {snapshot && <p className="fine">Snapshot · {new Date(snapshot.at).toLocaleString()} · {snapshot.country} · {snapshot.budget}h · {snapshot.basis}</p>}
    {snapshot && <details><summary>Snapshot assumptions</summary>
      <p className="fine">{snapshot.field} · {snapshot.query || 'All roles'} · {snapshot.goal}</p>
      <p className="fine">Confirmed skills · {snapshot.confirmed.join(', ') || 'None'}</p>
      <p className="fine">Hypothetical plan · {snapshot.skills.join(', ') || 'None'}</p>
    </details>}
    {comparison && <div aria-live="polite">
      <p>{comparison.gained.length} gained · {comparison.lost.length} lost · {comparison.changed.length} changed coverage state</p>
      <p className="fine">{comparison.scopeChanged ? 'Planning assumptions changed.' : 'Planning assumptions unchanged.'} Listing IDs are compared directly.</p>
      {[['Gained', comparison.gained], ['Lost', comparison.lost], ['Changed', comparison.changed]].map(([label, rows]) => rows.length > 0 &&
        <details key={label}><summary>{label} listings · {rows.length}</summary>
          <ul>{rows.map(row => <li key={row.id}>{row.url ? <a href={row.url} target="_blank" rel="noreferrer">{row.title}</a> : row.title}
            {' '}· {row.source} · {row.previousState ? row.previousState + ' → ' : ''}{row.state}</li>)}</ul>
        </details>)}
    </div>}
    {profile.isSample && <p className="fine">Set up your profile to save a replay.</p>}
    {!ready && <p className="fine">A loaded job index is required to save or compare a replay.</p>}
  </section>;
}
