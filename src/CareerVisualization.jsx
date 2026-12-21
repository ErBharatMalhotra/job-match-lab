import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Globe2, Minus, Plus, RotateCcw } from 'lucide-react';
import { boardData, galaxyData, globeData, terrainData } from './lib/career-visual-data.js';
import { drawCareerScene } from './lib/career-visual-renderer.js';
import './career-visualizations.css';

const descriptions = {
  globe: ['Job globe', 'Country counts use explicit location support. A posting can count in multiple countries; unclear locations are excluded.'],
  terrain: ['Career terrain', 'The eight largest fields in the current search. Height represents recently observed posting counts.'],
  galaxy: ['Skill galaxy', 'Connections show skills detected together in the same posting. Node size reflects frequency.'],
  board: ['Application board', 'Column height shows saved applications by status. Follow-ups and application details stay in this browser.']
};
const EMPTY_LIST = [];
const EMPTY_OBJECT = {};
const initialCamera = type => type === 'globe'
  ? { yaw: -79 * Math.PI / 180, pitch: 22 * Math.PI / 180, zoom: 1 }
  : { yaw: -.35, pitch: .35, zoom: 1 };
function cameraFor(node, type) {
  if (type !== 'globe' || !node?.point) return null;
  return { yaw: -node.point[1] * Math.PI / 180, pitch: node.point[0] * Math.PI / 180, zoom: 1 };
}

export default function CareerVisualization({ type, jobs = EMPTY_LIST, now, profile, added = EMPTY_LIST, mode = 'required',
  saved = EMPTY_OBJECT, today, onCountry, onField, onSkill, onStatus }) {
  const data = useMemo(() => {
    if (type === 'globe') return globeData(jobs, now);
    if (type === 'terrain') {
      const result = terrainData(jobs, now);
      return { ...result, nodes: result.nodes.slice(0, 8) };
    }
    if (type === 'galaxy') return galaxyData(jobs, now, profile.country, profile.skills, added, mode);
    return boardData(saved, today);
  }, [type, jobs, now, profile, added, mode, saved, today]);
  const [selectedId, setSelectedId] = useState(null);
  const selected = data.nodes.find(n => n.id === selectedId) || data.nodes[0];
  const [camera, setCamera] = useState(() => initialCamera(type));
  const canvasRef = useRef(null), hits = useRef([]), drag = useRef(null);
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const draw = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    const render = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = canvas.getBoundingClientRect();
        if (!canvas.getContext('2d')) { setCanvasAvailable(false); return; }
        hits.current = drawCareerScene(canvas, type, data, selected?.id, camera,
          rect.width, rect.height, Math.min(window.devicePixelRatio || 1, 1.75));
      });
    };
    draw.current = render;
    const observer = new ResizeObserver(render);
    observer.observe(canvas); render();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); draw.current = null; };
  }, [type, data, selected?.id, camera]);
  const choose = id => {
    const node = data.nodes.find(n => n.id === id);
    if (!node) return;
    setSelectedId(id);
    const next = cameraFor(node, type);
    if (next) setCamera(next);
  };
  const turn = (yaw, pitch) => setCamera(c => ({ ...c, yaw: c.yaw + yaw,
    pitch: Math.max(-1.35, Math.min(1.35, c.pitch + pitch)) }));
  const zoom = delta => setCamera(c => ({ ...c, zoom: Math.max(.65, Math.min(1.35, c.zoom + delta)) }));
  const pointerDown = e => {
    drag.current = { x: e.clientX, y: e.clientY, distance: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove = e => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY, distance: drag.current.distance + Math.abs(dx) + Math.abs(dy) };
    if (dx || dy) turn(dx * .009, dy * .009);
  };
  const pointerUp = e => {
    const state = drag.current; drag.current = null;
    if (!state || state.distance > 5) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const hit = hits.current.map(h => ({ ...h, distance: Math.hypot(h.x - x, h.y - y) }))
      .sort((a,b) => a.distance - b.distance)[0];
    if (hit && hit.distance < 25) choose(hit.id);
  };
  const [title, description] = descriptions[type];
  return <section className="career-viz" aria-label={title}>
    <div className="viz-heading"><div><div className="viz-kicker"><Box size={14}/> INTERACTIVE 3D</div>
      <h2>{title}</h2></div><span className="viz-total">{data.total} {type === 'board' ? 'saved' : 'postings'}</span></div>
    <p className="viz-description">{description}</p>
    {type === 'galaxy' && profile?.isSample && <p className="viz-description">Using the sample profile. Update your profile for personal results.</p>}
    <div className="viz-layout">
      <div className="viz-stage">
        {canvasAvailable && <canvas ref={canvasRef} aria-hidden="true" onPointerDown={pointerDown}
          onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { drag.current = null; }}/>}
        {!canvasAvailable && <p>3D rendering is unavailable. Use the data selector.</p>}
        <div className="viz-controls" aria-label="3D camera controls">
          <button onClick={() => turn(-.25, 0)} aria-label="Rotate left">←</button>
          <button onClick={() => turn(.25, 0)} aria-label="Rotate right">→</button>
          <button onClick={() => turn(0, -.2)} aria-label="Rotate up">↑</button>
          <button onClick={() => turn(0, .2)} aria-label="Rotate down">↓</button>
          <button onClick={() => zoom(-.15)} aria-label="Zoom out"><Minus size={15}/></button>
          <button onClick={() => zoom(.15)} aria-label="Zoom in"><Plus size={15}/></button>
          <button onClick={() => setCamera(cameraFor(selected, type) || initialCamera(type))} aria-label="Reset 3D view"><RotateCcw size={15}/></button>
        </div>
      </div>
      <div className="viz-inspector">
        {data.nodes.length ? <>
          <label>Explore data<select value={selected?.id || ''} onChange={e => choose(e.target.value)}>
            {data.nodes.map(n => <option key={n.id} value={n.id}>{n.label} · {n.count}</option>)}
          </select></label>
          <div className="viz-selection" aria-live="polite"><strong>{selected.label}</strong>
            <span>{selected.count} {type === 'board' ? 'applications' : 'postings'}</span>
            {type === 'board' && <span>{selected.due} follow-ups due</span>}
            {type === 'galaxy' && <span>{selected.state === 'confirmed' ? 'Confirmed skill' : selected.state === 'hypothetical' ? 'Hypothetical skill' : 'Not in confirmed profile'}</span>}
          </div>
          {type === 'globe' && <button className="viz-action" onClick={() => onCountry?.(selected.id)}><Globe2 size={15}/> Filter to country</button>}
          {type === 'terrain' && <button className="viz-action" onClick={() => onField?.(selected.id)}>Filter to field</button>}
          {type === 'galaxy' && selected.state !== 'confirmed' && <button className="viz-action" onClick={() => onSkill?.(selected.id)}>
            {selected.state === 'hypothetical' ? 'Remove from scenario' : 'Add to scenario'}</button>}
          {type === 'board' && <button className="viz-action" onClick={() => onStatus?.(selected.id)}>Filter applications</button>}
        </> : <p>No recent data for this view. Try changing the filters.</p>}
        <p className="viz-hint">Drag to rotate, or use the camera controls. Select any item to inspect its count.</p>
        {type === 'galaxy' && <p className="viz-hint">Teal: confirmed · Amber: hypothetical · Blue: missing. Showing up to 14 frequent skills.</p>}
      </div>
    </div>
  </section>;
}
