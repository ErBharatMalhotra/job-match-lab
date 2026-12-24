import { safeUrl } from './matching.js';

export const MAX_SUBMISSION_RECEIPTS = 10;

// Compare exact lines after normalizing line endings. Limit the matrix for local devices.
export function compareReceiptResume(submitted, current) {
  if (typeof submitted !== 'string' || typeof current !== 'string' || !current.trim())
    return { available:false, reason:'No current saved resume preview is available.' };
  const split = text => text.replace(/\r\n?/g, '\n').split('\n');
  const before = split(submitted), after = split(current);
  if (submitted.length > 50000 || current.length > 50000 || before.length > 500 || after.length > 500)
    return { available:false, reason:'Comparison is limited to 50,000 characters and 500 lines per resume.' };
  const width = after.length + 1;
  const lengths = new Uint16Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      lengths[i * width + j] = before[i] === after[j] ? 1 + lengths[(i + 1) * width + j + 1]
        : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  const changes = [];
  let i = 0, j = 0, removed = 0, added = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) { i++; j++; }
    else if (i < before.length && (j === after.length || lengths[(i + 1) * width + j] >= lengths[i * width + j + 1])) {
      changes.push({ type:'removed', line:i + 1, text:before[i] }); removed++; i++;
    } else {
      changes.push({ type:'added', line:j + 1, text:after[j] }); added++; j++;
    }
  }
  return { available:true, added, removed, changes };
}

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
