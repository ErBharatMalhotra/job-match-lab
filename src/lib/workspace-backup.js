import { APPLICATION_STATUSES } from './application-activity.js';
import { validListingReviews } from './listing-skill-review.js';
import { MAX_SUBMISSION_RECEIPTS } from './submission-receipts.js';
import { JOB_FIELDS } from './fields.js';

export const BACKUP_KEYS = [
  'jml-profile', 'jml-saved', 'jml-versions', 'jml-decision', 'jml-kits',
  'jml-kit-target', 'jml-searches', 'jml-scenarios', 'jml-assessments', 'jml-listing-reviews'
];
export const MAX_BACKUP_BYTES = 4 * 1024 * 1024;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = value => Array.isArray(value) && value.every(v => typeof v === 'string');
const optionalStrings = (value, keys) => keys.every(key => value[key] === undefined || typeof value[key] === 'string');
const webUrl = value => {
  try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
};
const validObservationFields = job => optionalStrings(job, ['title', 'company', 'location', 'source', 'field', 'category', 'feedState', 'lastSeenAt', 'lastCheckedAt'])
  && (job.skills === undefined || strings(job.skills))
  && (job.skillEvidence === undefined || object(job.skillEvidence) && Object.values(job.skillEvidence).every(v => typeof v === 'string'))
  && (job.changes === undefined || Array.isArray(job.changes) && job.changes.every(c =>
    object(c) && strings(c.addedSkills) && strings(c.removedSkills) && typeof c.detectedAt === 'string'));
const safeJob = job => object(job) && ['id', 'title', 'company', 'url'].every(key => typeof job[key] === 'string' && !!job[key])
  && webUrl(job.url) && validObservationFields(job)
  && (job.alternates === undefined || Array.isArray(job.alternates) && job.alternates.every(a =>
    object(a) && typeof a.id === 'string' && typeof a.source === 'string' && webUrl(a.url) && validObservationFields(a) &&
    (!(a.title && Array.isArray(a.skills)) || typeof a.company === 'string' && !!a.company)));
const integers = value => Array.isArray(value) && value.every(Number.isSafeInteger);
const nullableTime = value => value === null || Number.isSafeInteger(value) && value >= 0;
const uniqueIds = items => new Set(items.map(item => item.id)).size === items.length;
const validAttempt = a => object(a) && typeof a.id === 'string' && typeof a.packId === 'string' &&
  ['study', 'timed'].includes(a.mode) && object(a.answers) && Number.isSafeInteger(a.index) &&
  Number.isSafeInteger(a.startedAt) && nullableTime(a.deadline) &&
  Array.isArray(a.questions) && a.index >= 0 && a.index < a.questions.length && a.questions.every(q =>
    object(q) && typeof q.id === 'string' && typeof q.prompt === 'string' && strings(q.options) &&
    q.options.length >= 2 && optionalStrings(q, ['topic', 'explanation']) &&
    Number.isSafeInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length) &&
  uniqueIds(a.questions) && Object.entries(a.answers).every(([id, answer]) => {
    const q = a.questions.find(item => item.id === id);
    return q && Number.isSafeInteger(answer) && answer >= 0 && answer < q.options.length;
  });
const validBank = s => object(s) && typeof s.id === 'string' && object(s.answers) &&
  nullableTime(s.deadline) && Number.isSafeInteger(s.index) && Array.isArray(s.items) &&
  s.index >= 0 && s.index < s.items.length && s.items.every(item =>
    object(item) && typeof item.id === 'string' && integers(item.order) &&
    new Set(item.order).size === item.order.length && item.order.every(n => n >= 0 && n < item.order.length)) &&
  uniqueIds(s.items) && Object.entries(s.answers).every(([id, answer]) => {
    const item = s.items.find(entry => entry.id === id);
    return item && (item.order.length ? Number.isSafeInteger(answer) && answer >= 0 && answer < item.order.length
      : typeof answer === 'string' && answer.length <= 4000);
  });

// Reject dangerous keys and excessive nesting before passing imported data to React.
function safeTree(value, depth = 0, budget = { nodes: 0 }) {
  if (++budget.nodes > 100000 || depth > 24) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'string') return value.length <= 200000;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.length <= 10000 && value.every(v => safeTree(v, depth + 1, budget));
  if (!object(value)) return false;
  const entries = Object.entries(value);
  return entries.length <= 10000 && entries.every(([key, item]) =>
    !['__proto__', 'prototype', 'constructor'].includes(key) && safeTree(item, depth + 1, budget));
}

function validWorkspace(data) {
  if (!object(data) || Object.keys(data).length !== BACKUP_KEYS.length ||
      !BACKUP_KEYS.every(key => Object.hasOwn(data, key) && object(data[key])) || !safeTree(data) ||
      !validListingReviews(data['jml-listing-reviews'])) return false;
  const p = data['jml-profile'], saved = data['jml-saved'], versions = data['jml-versions'];
  if (data['jml-decision'].replay != null && !validDecisionReplay(data['jml-decision'].replay)) return false;
  const target = data['jml-kit-target'], searches = data['jml-searches'], practice = data['jml-assessments'];
  if (!optionalStrings(p, ['name', 'country', 'headline', 'contact', 'education', 'field']) ||
      typeof p.name !== 'string' || typeof p.country !== 'string' || !strings(p.skills) || !strings(p.bullets) ||
      (p.isSample !== undefined && typeof p.isSample !== 'boolean') ||
      (p.skillProofs !== undefined && (!object(p.skillProofs) || !Object.values(p.skillProofs).every(proof =>
        object(proof) && typeof proof.note === 'string' && typeof proof.recordedAt === 'string')))) return false;
  if (!Object.entries(saved).every(([id, entry]) => object(entry) && APPLICATION_STATUSES.includes(entry.status) &&
      safeJob(entry.job) && entry.job.id === id && (entry.activity === undefined || Array.isArray(entry.activity) && entry.activity.every(a =>
        object(a) && optionalStrings(a, ['id', 'type', 'text', 'at'])) ) &&
      (entry.contact === undefined || object(entry.contact) && optionalStrings(entry.contact, ['name', 'email'])) &&
      (entry.followUp === undefined || object(entry.followUp) && optionalStrings(entry.followUp, ['date', 'action'])) &&
      (entry.submissions === undefined || Array.isArray(entry.submissions) && entry.submissions.length <= MAX_SUBMISSION_RECEIPTS &&
        entry.submissions.every(r => object(r) && typeof r.id === 'string' && typeof r.recordedAt === 'string' &&
          Number.isFinite(Date.parse(r.recordedAt)) && typeof r.resume === 'string' && r.resume.length > 0 && r.resume.length <= 50000 &&
          typeof r.letter === 'string' && r.letter.length <= 20000 && object(r.listing) &&
          ['title','company','source','url'].every(key => typeof r.listing[key] === 'string') &&
          (!r.listing.url || webUrl(r.listing.url)))))) return false;
  if (!Object.values(versions).every(v => {
    if (!object(v) || !strings(v.sourceBullets)) return false;
    const validIndex = i => Number.isSafeInteger(i) && i >= 0 && i < v.sourceBullets.length;
    return (v.selected === null || Array.isArray(v.selected) && v.selected.every(validIndex) && new Set(v.selected).size === v.selected.length) &&
      object(v.overrides) && Object.entries(v.overrides).every(([key, text]) =>
        /^(0|[1-9]\d*)$/.test(key) && validIndex(Number(key)) && typeof text === 'string');
  })) return false;
  if (!Object.values(data['jml-kits']).every(k => object(k) && ['letters', 'notes', 'completed'].every(key =>
      object(k[key]) && Object.values(k[key]).every(v => key === 'completed' ? typeof v === 'boolean' : typeof v === 'string')) &&
      typeof k.date === 'string' && (typeof k.minutes === 'number' || typeof k.minutes === 'string'))) return false;
  if (target.job !== null && !safeJob(target.job)) return false;
  if (!Array.isArray(searches.items) || !searches.items.every(s => object(s) && typeof s.id === 'string' &&
      object(s.criteria) && optionalStrings(s.criteria, ['query', 'country', 'source', 'field']) &&
      (s.seen === undefined || strings(s.seen)))) return false;
  const scenarios = data['jml-scenarios'];
  if (['drafts', 'runs'].some(key => scenarios[key] != null && (!Array.isArray(scenarios[key]) ||
      scenarios[key].length !== 3 || !scenarios[key].every(object)))) return false;
  if (practice.history !== undefined && (!Array.isArray(practice.history) || !practice.history.every(validAttempt))) return false;
  if (practice.active != null && !validAttempt(practice.active)) return false;
  if (practice.bankSession != null && !validBank(practice.bankSession)) return false;
  if (practice.bankHistory !== undefined && (!Array.isArray(practice.bankHistory) || !practice.bankHistory.every(validBank))) return false;
  for (const key of ['guidedDrafts', 'labDrafts', 'companyAnswers']) {
    if (practice[key] !== undefined && !object(practice[key])) return false;
  }
  if (!Object.values(practice.guidedDrafts || {}).every(d => object(d) && typeof d.text === 'string' && integers(d.reviewed))) return false;
  if (!Object.values(practice.labDrafts || {}).every(v => typeof v === 'string')) return false;
  if (!Object.values(practice.companyAnswers || {}).every(a => object(a) &&
      (typeof a.value === 'string' || Number.isSafeInteger(a.value)) && typeof a.reviewed === 'boolean' && integers(a.checks))) return false;
  if (practice.labEvidence !== undefined && (!Array.isArray(practice.labEvidence) || !practice.labEvidence.every(object))) return false;
  if (practice.careerGuidePreferences !== undefined) {
    const prefs = practice.careerGuidePreferences;
    if (!object(prefs) || (prefs.field !== undefined && !JOB_FIELDS.includes(prefs.field)) ||
        (prefs.priority !== undefined && !['balanced','growth','explore','judgment'].includes(prefs.priority)) ||
        (prefs.hours !== undefined && (!Number.isFinite(prefs.hours) || prefs.hours < 0 || prefs.hours > 1000)) ||
        (prefs.assumeAssistance !== undefined && typeof prefs.assumeAssistance !== 'boolean')) return false;
  }
  if (practice.dailyPlanState !== undefined) {
    const state = practice.dailyPlanState;
    if (!object(state) || typeof state.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(state.day) ||
        ![15,30,60].includes(state.minutes) || !strings(state.reviewed) || state.reviewed.length > 100 ||
        typeof state.practice !== 'string') return false;
  }
  return true;
}

export function createWorkspaceBackup(workspace, now = new Date().toISOString()) {
  const data = Object.fromEntries(BACKUP_KEYS.map(key => [key, workspace[key] ?? (key === 'jml-listing-reviews' ? {} : undefined)]));
  if (!validWorkspace(data)) throw new Error('This workspace contains data that cannot be backed up safely.');
  const backup = { format: 'job-match-lab-workspace', version: 1, createdAt: now, data };
  const encoder = new TextEncoder();
  let text = JSON.stringify(backup, null, 2);
  // Formatting can push an otherwise valid workspace over the import limit.
  if (encoder.encode(text).byteLength > MAX_BACKUP_BYTES) text = JSON.stringify(backup);
  if (encoder.encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error('Workspace backup exceeds 4 MB.');
  return text;
}

export function parseWorkspaceBackup(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES)
    throw new Error('Backup exceeds 4 MB.');
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('Choose a valid JSON backup file.'); }
  // Earlier version 1 backups predate listing reviews.
  if (object(value?.data) && !Object.hasOwn(value.data, 'jml-listing-reviews'))
    value.data['jml-listing-reviews'] = {};
  if (!object(value) || value.format !== 'job-match-lab-workspace' || value.version !== 1 ||
      typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt)) || !validWorkspace(value.data))
    throw new Error('This backup has an unsupported version or invalid workspace data.');
  return value;
}

// Restore only the current workspace namespace. Roll back if storage rejects a write.
export function restoreWorkspaceBackup(backup, storage, keyFor) {
  const validated = parseWorkspaceBackup(JSON.stringify(backup));
  const keys = BACKUP_KEYS.map(key => keyFor(key));
  if (new Set(keys).size !== keys.length) throw new Error('Invalid workspace storage scope.');
  const previous = keys.map(key => storage.getItem(key));
  let written = 0;
  try {
    keys.forEach((key, i) => { storage.setItem(key, JSON.stringify(validated.data[BACKUP_KEYS[i]])); written++; });
  } catch {
    let restored = true;
    keys.slice(0, written).forEach(key => {
      try { storage.removeItem(key); } catch { restored = false; }
    });
    keys.slice(0, written).forEach((key, i) => {
      try { if (previous[i] !== null) storage.setItem(key, previous[i]); }
      catch { restored = false; }
    });
    throw new Error(restored ? 'Storage is full or unavailable. Your previous workspace was restored.'
      : 'Storage failed during recovery. Keep your backup and check browser storage before continuing.');
  }
}

export function backupSummary(backup) {
  const data = backup.data;
  return { applications: Object.keys(data['jml-saved']).length, resumeVersions: Object.keys(data['jml-versions']).length,
    savedSearches: data['jml-searches'].items.length, practiceSessions: data['jml-assessments'].history?.length || 0 };
}
import { validDecisionReplay } from './decision-replay.js';
