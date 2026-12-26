import { COUNTRIES } from './scenarios.js';
import { JOB_FIELDS, jobField } from './fields.js';
import { locationStatus, simulationSkills } from './matching.js';
import { APPLICATION_STATUSES, followUpState } from './application-activity.js';
import { postingFreshness } from './freshness.js';

export const COUNTRY_POINTS = {
  India: [22, 79], 'United States': [39, -98], 'United Kingdom': [55, -3],
  Canada: [57, -106], Germany: [51, 10], Australia: [-25, 134],
  France: [46, 2], Brazil: [-14, -52], Japan: [36, 138],
  Belarus: [53, 28], Colombia: [4, -74], Estonia: [59, 26], Ireland: [53, -8],
  Italy: [42, 12], Mexico: [23, -102], Netherlands: [52, 5], 'New Zealand': [-41, 174],
  Pakistan: [30, 69], Panama: [9, -80], Poland: [52, 19], Portugal: [39, -8],
  Singapore: [1.35, 103.8], Slovakia: [48, 19], Spain: [40, -4]
};

const recent = (jobs, now) => jobs.filter(job => postingFreshness(job, now) === 'recent');

export function globeData(jobs, now) {
  const sample = recent(jobs, now);
  return { nodes: COUNTRIES.map(country => ({
    id: country, label: country, point: COUNTRY_POINTS[country],
    count: sample.filter(job => locationStatus(job.location, country) === 'supported').length
  })), edges: [], total: sample.length };
}

export function terrainData(jobs, now) {
  const sample = recent(jobs, now);
  const nodes = JOB_FIELDS.map(field => ({
    id: field, label: field, count: sample.filter(job => jobField(job) === field).length
  })).filter(node => node.count).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return { nodes, edges: [], total: sample.length };
}

export function galaxyData(jobs, now, country, confirmed, added, mode) {
  const sample = recent(jobs, now).filter(job => locationStatus(job.location, country) === 'supported');
  const counts = new Map();
  const pairs = new Map();
  for (const job of sample) {
    const skills = [...new Set(simulationSkills(job, mode))].sort();
    for (let i = 0; i < skills.length; i++) {
      counts.set(skills[i], (counts.get(skills[i]) || 0) + 1);
      for (let j = i + 1; j < skills.length; j++) {
        const key = JSON.stringify([skills[i], skills[j]]);
        pairs.set(key, (pairs.get(key) || 0) + 1);
      }
    }
  }
  const nodes = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14)
    .map(([skill, count]) => ({ id: skill, label: skill, count,
      state: confirmed.includes(skill) ? 'confirmed' : added.includes(skill) ? 'hypothetical' : 'missing' }));
  const ids = new Set(nodes.map(node => node.id));
  const edges = [...pairs].map(([key, weight]) => {
    const [a, b] = JSON.parse(key); return { a, b, weight };
  }).filter(edge => ids.has(edge.a) && ids.has(edge.b))
    .sort((a, b) => b.weight - a.weight || a.a.localeCompare(b.a) || a.b.localeCompare(b.b)).slice(0, 24);
  return { nodes, edges, total: sample.length };
}

export function boardData(saved, today) {
  const entries = Object.values(saved);
  const nodes = APPLICATION_STATUSES.map(status => {
    const matching = entries.filter(entry => entry.status === status);
    return { id: status, label: status, count: matching.length,
      due: matching.filter(entry => ['today', 'overdue'].includes(followUpState(entry, today))).length };
  });
  return { nodes, edges: [], total: entries.length };
}
