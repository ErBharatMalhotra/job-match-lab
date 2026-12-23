import { EXECUTABLE_TASKS } from './executable-practice.js';
import { SKILLS } from './matching.js';

// A passed exercise is local practice evidence, never a confirmed profile skill.
export function practiceImpact(taskId, result, now = Date.now()) {
  const task = EXECUTABLE_TASKS.find(item => item.id === taskId);
  const count = task?.language === 'SQL' ? task.setups?.length : task?.cases?.length;
  if (!task || !SKILLS.includes(task.language) || !count || result?.error ||
      !Array.isArray(result?.results) || result.results.length !== count ||
      !result.results.every(row => row?.passed === true) || !Number.isFinite(now)) return null;
  return { taskId, skill:task.language, checks:count, completedAt:now };
}

export function savePracticeImpact(store, impact) {
  if (!impact) return store;
  return { ...store, labEvidence:[impact, ...(store.labEvidence || []).filter(row => row.taskId !== impact.taskId)].slice(0, 20) };
}

export function practiceSkills(records, confirmed = []) {
  return [...new Set((Array.isArray(records) ? records : []).map(row =>
    EXECUTABLE_TASKS.find(task => task.id === row?.taskId)?.language)
    .filter(skill => SKILLS.includes(skill) && !confirmed.includes(skill)))];
}

// Only recommend exercises with an explicit concept connection. An incorrect
// answer is a prompt for practice, not a diagnosis of professional ability.
const topicTasks = {
  Algorithms: ['unique-ids', 'Practice membership checks and duplicate IDs.'],
  'Prefix sums': ['incident-window', 'Practice sums over consecutive ranges.'],
  'Boundary tests': ['capacity', 'Practice handling zero and overbooked capacity.']
};

export function practiceRecommendations(rows) {
  const recommendations = new Map();
  for (const row of rows || []) {
    const mapping = Object.hasOwn(topicTasks, row.topic) ? topicTasks[row.topic] : null;
    if (row.correctAnswer || !mapping || recommendations.has(mapping[0])) continue;
    const task = EXECUTABLE_TASKS.find(item => item.id === mapping[0]);
    if (task) recommendations.set(task.id, { taskId:task.id, title:task.title, topic:row.topic, reason:mapping[1] });
  }
  return [...recommendations.values()];
}
