import { safeUrl } from './matching.js';

export const MAX_SUBMISSION_RECEIPTS = 10;
export function savedResumeStartingText(profile, version) {
  if (!profile || profile.isSample || !Array.isArray(version?.sourceBullets)) return '';
  const selected = Array.isArray(version.selected) ? version.selected : version.sourceBullets.map((_, i) => i);
  const bullets = selected.filter(i => Number.isInteger(i) && i >= 0 && i < version.sourceBullets.length)
    .map(i => version.overrides?.[i] ?? version.sourceBullets[i]).filter(text => typeof text === 'string' && text.trim());
  return [profile.name, profile.headline, profile.contact, 'Experience', ...bullets.map(text => '• ' + text),
    'Skills', (profile.skills || []).join(' · '), profile.education && 'Education', profile.education]
    .filter(Boolean).join('\n');
}

// A receipt records only text the user confirms was actually submitted.
export function addSubmissionReceipt(entry, draft, now = Date.now()) {
  if (!entry?.job || draft?.confirmed !== true || typeof draft.resume !== 'string' ||
      typeof draft.letter !== 'string') return entry;
  const resume = draft.resume.trim(), letter = draft.letter.trim();
  const receipts = entry.submissions || [];
  if (!resume || resume.length > 50000 || letter.length > 20000 || receipts.length >= MAX_SUBMISSION_RECEIPTS ||
      receipts.some(r => r.resume === resume && r.letter === letter)) return entry;
  const { title, company, source } = entry.job;
  const receipt = { id:globalThis.crypto?.randomUUID?.() || String(now) + '-' + Math.random(),
    recordedAt:new Date(now).toISOString(), resume, letter,
    listing:{ title, company, source:source || '', url:safeUrl(entry.job.url) } };
  return { ...entry, submissions:[...receipts, receipt] };
}

export function removeSubmissionReceipt(entry, id) {
  if (!entry || !Array.isArray(entry.submissions)) return entry;
  return { ...entry, submissions:entry.submissions.filter(receipt => receipt.id !== id) };
}
