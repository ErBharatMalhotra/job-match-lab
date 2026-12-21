import { describe, expect, it } from 'vitest';
import { boardData, galaxyData, globeData, terrainData } from '../src/lib/career-visual-data.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const job = (id, location, skills, extra = {}) => ({
  id, title: 'Software Engineer', location, skills,
  skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])),
  lastSeenAt: '2026-12-20T11:00:00Z', feedState: 'seen', ...extra
});
const jobs = [
  job('a', 'India', ['JavaScript', 'React']),
  job('b', 'India', ['JavaScript', 'TypeScript']),
  job('c', 'United States', ['Python']),
  job('old', 'India', ['Python'], { lastSeenAt: '2026-12-16T11:00:00Z' }),
  job('failed', 'India', ['Python'], { feedState: 'source_unavailable' })
];

describe('3D visualization data', () => {
  it('counts only recent explicitly supported countries', () => {
    const data = globeData(jobs, now);
    expect(data.total).toBe(3);
    expect(data.nodes.find(n => n.id === 'India').count).toBe(2);
    expect(data.nodes.find(n => n.id === 'United States').count).toBe(1);
    expect(data.nodes.find(n => n.id === 'Japan').count).toBe(0);
  });
  it('groups recent postings by field without including stale observations', () => {
    const data = terrainData(jobs, now);
    expect(data.total).toBe(3);
    expect(data.nodes[0]).toMatchObject({ id: 'Technology', count: 3 });
    expect(terrainData([], now).nodes).toEqual([]);
  });
  it('marks hypothetical skills and connects only observed co-occurrences', () => {
    const data = galaxyData(jobs, now, 'India', ['JavaScript'], ['React'], 'required');
    expect(data.total).toBe(2);
    expect(data.nodes.find(n => n.id === 'JavaScript')).toMatchObject({ count: 2, state: 'confirmed' });
    expect(data.nodes.find(n => n.id === 'React').state).toBe('hypothetical');
    expect(data.nodes.some(n => n.id === 'Python')).toBe(false);
    expect(data.edges).toHaveLength(2);
    expect(data.edges.some(e => e.a === 'React' && e.b === 'TypeScript')).toBe(false);
  });
  it('honors requirement cues and handles missing signals', () => {
    const sample = [job('x', 'India', ['React'], { skillEvidence: { React: 'preferred' } })];
    expect(galaxyData(sample, now, 'India', [], [], 'required').nodes).toEqual([]);
    expect(galaxyData(sample, now, 'India', [], [], 'mentions').nodes).toHaveLength(1);
  });
  it('counts local follow-ups without including closed applications', () => {
    const data = boardData({
      a: { status: 'Applied', followUp: { date: '2026-12-20' } },
      b: { status: 'Applied', followUp: { date: '2026-12-19' } },
      c: { status: 'Closed', followUp: { date: '2026-12-19' } }
    }, '2026-12-20');
    expect(data.total).toBe(3);
    expect(data.nodes.find(n => n.id === 'Applied')).toMatchObject({ count: 2, due: 2 });
    expect(data.nodes.find(n => n.id === 'Closed')).toMatchObject({ count: 1, due: 0 });
  });
});
