export const APPLICATION_STATUSES = ['Saved', 'Preparing', 'Applied', 'Interview', 'Offer', 'Closed'];

function event(type, text, now = Date.now()) {
  return { id: globalThis.crypto?.randomUUID?.() || now + '-' + Math.random().toString(36).slice(2),
    type, text, at: new Date(now).toISOString() };
}
export function createApplication(job, now = Date.now()) {
  return { status: 'Saved', job, activity: [event('status', 'Saved', now)] };
}
export function changeApplicationStatus(entry, status, now = Date.now()) {
  if (!entry || !APPLICATION_STATUSES.includes(status) || entry.status === status) return entry;
  return { ...entry, status, activity: [...(entry.activity || []), event('status', status, now)] };
}
export function addApplicationNote(entry, text, now = Date.now()) {
  const note = String(text || '').trim();
  if (!entry || !note || note.length > 1000) return entry;
  return { ...entry, activity: [...(entry.activity || []), event('note', note, now)] };
}
export function removeApplicationNote(entry, id) {
  if (!entry) return entry;
  return { ...entry, activity: (entry.activity || []).filter(item => item.id !== id || item.type !== 'note') };
}
export function localDay(now = Date.now()) {
  const date = new Date(now);
  const pad = n => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}
export function validDay(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return year >= 1900 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
export function followUpState(entry, today = localDay()) {
  const day = entry?.followUp?.date;
  if (entry?.status === 'Closed' || !day || !validDay(day)) return 'none';
  return day < today ? 'overdue' : day === today ? 'today' : 'upcoming';
}
export function updateApplicationDetails(entry, details, now = Date.now()) {
  if (!entry || !validDay(details.date || '')) return entry;
  const followUp = { date: details.date || '', action: String(details.action || '').trim().slice(0, 300) };
  const contact = { name: String(details.name || '').trim().slice(0, 120), email: String(details.email || '').trim().slice(0, 254) };
  const oldDate = entry.followUp?.date || '';
  const changed = oldDate !== followUp.date || (!!followUp.date && (entry.followUp?.action || '') !== followUp.action);
  const activity = changed ? [...(entry.activity || []), event('followup',
    followUp.date ? 'Follow-up scheduled for ' + followUp.date : 'Follow-up cleared', now)] : (entry.activity || []);
  return { ...entry, followUp, contact, activity };
}
