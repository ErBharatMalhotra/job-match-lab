import { fullSyncTime } from './targeted-feed-recovery.js';
export const HOUR = 60 * 60 * 1000;
export const MIN_REFRESH_INTERVAL = 20 * HOUR;
export const RECOVERY_AGE = 22 * HOUR;

function validTime(value, now) {
  const time = Date.parse(value || '');
  return Number.isFinite(time) && time <= now + 5 * 60 * 1000 ? time : null;
}

// A missing attempt means the API confirmed no recent refresh step ran.
// API errors must be handled by the caller and must never allow a refresh.
export function refreshPolicy({ mode, snapshot, lastAttemptAt = null, active = false, now = Date.now() }) {
  if (!['primary', 'recovery'].includes(mode)) throw new Error('Unknown refresh mode');
  const attempted = validTime(lastAttemptAt, now);
  if (lastAttemptAt && attempted === null) return { allow: false, reason: 'Invalid attempt timestamp' };
  const storedAttempt = validTime(snapshot?.lastFeedAttemptAt, now);
  if (snapshot?.lastFeedAttemptAt && storedAttempt === null) return { allow:false, reason:'Invalid stored attempt timestamp' };
  if (active) return { allow: false, reason: 'A refresh workflow is active' };
  if (storedAttempt !== null && now - storedAttempt < MIN_REFRESH_INTERVAL)
    return { allow:false, reason:'Refresh cooldown is active' };
  if (attempted !== null && now - attempted < MIN_REFRESH_INTERVAL)
    return { allow: false, reason: 'Refresh cooldown is active' };
  if (mode === 'primary') return { allow: true, reason: 'Cooldown clear' };
  const generated = validTime(fullSyncTime(snapshot), now);
  const healthy = Array.isArray(snapshot?.sourceStatus) && snapshot.sourceStatus.some(s => s.state === 'ok');
  if (generated !== null && healthy && now - generated < RECOVERY_AGE)
    return { allow: false, reason: 'Index is within the recovery window' };
  return { allow: true, reason: healthy ? 'Index refresh is overdue' : 'Index has no successful source' };
}
