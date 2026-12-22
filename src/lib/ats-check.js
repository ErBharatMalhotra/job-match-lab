import { classifySkillEvidence, extractSkills } from './matching.js';
import { suggestWording } from './resume.js';

// A transparent local estimate of explicit skill coverage. This is not an
// employer's ATS score and does not infer experience from keyword presence.
export function analyzeAts({ resume = '', description = '', job = null, confirmed = [] } = {}) {
  const text = String(resume).slice(0, 100000);
  const evidence = job
    ? Object.fromEntries((job.skills || []).map(skill => [skill, job.skillEvidence?.[skill] || 'mentioned']))
    : classifySkillEvidence(String(description).slice(0, 30000));
  const present = new Set(extractSkills(text));
  const lines = text.split('\n');
  const excerpts = new Map();
  for (const line of lines) for (const skill of extractSkills(line))
    if (!excerpts.has(skill)) excerpts.set(skill, line.trim().slice(0, 220));
  const confirmedSet = new Set(confirmed);
  const weight = { required:3, preferred:2, mentioned:1, optional:0 };
  const rows = Object.entries(evidence).map(([skill, kind]) => ({
    skill, kind:kind in weight ? kind : 'mentioned', present:present.has(skill), confirmed:confirmedSet.has(skill),
    excerpt:excerpts.get(skill) || ''
  })).sort((a, b) => (weight[b.kind] - weight[a.kind]) || a.skill.localeCompare(b.skill));
  const total = rows.reduce((n, row) => n + weight[row.kind], 0);
  const matched = rows.reduce((n, row) => n + (row.present ? weight[row.kind] : 0), 0);
  const checks = [
    { label:'Selectable text', pass:!!text.trim() },
    { label:'Experience section', pass:/^\s*(?:professional |work |employment |career )?(?:experience|employment history|work history)\s*:?[ \t]*$/im.test(text) },
    { label:'Skills section', pass:/^\s*(?:(?:technical|core|key|professional) )?(?:skills|competencies|technologies|expertise)\s*:?[ \t]*$/im.test(text) },
    { label:'Contact email', pass:/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text) }
  ];
  const edits = text.split('\n').map((line, index) => {
    const prefix = line.match(/^\s*(?:[-*•]\s+)?/)?.[0] || '';
    return { line, index, suggestion:prefix + suggestWording(line.slice(prefix.length)) };
  }).filter(item => item.suggestion !== item.line && item.line.trim().length > 8);
  return { rows, score:total ? Math.round(100 * matched / total) : null, checks, edits,
    matched:rows.filter(row => row.present && weight[row.kind] > 0).length,
    eligible:rows.filter(row => weight[row.kind] > 0).length };
}

export function appendConfirmedSkill(text, skill, confirmed) {
  if (!confirmed.includes(skill) || extractSkills(text).includes(skill)) return text;
  const lines = text.trimEnd().split('\n');
  const heading = lines.findIndex(line => /^\s*(?:(?:technical|core|key|professional) )?skills\s*:?[ \t]*$/i.test(line));
  if (heading >= 0) { lines.splice(heading + 1, 0, skill); return lines.join('\n'); }
  return text.trimEnd() + '\n\nSkills\n' + skill;
}

export function applyLineSuggestion(text, edit) {
  const lines = text.split('\n');
  if (!edit || lines[edit.index] !== edit.line) return text;
  lines[edit.index] = edit.suggestion;
  return lines.join('\n');
}
