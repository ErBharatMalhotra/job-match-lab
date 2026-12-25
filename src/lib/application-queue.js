import { followUpState } from './application-activity.js';

// One next action per open application. Priority is a visible rule, not a hiring score.
export function applicationQueue(saved, listingReviews, today) {
  return Object.entries(saved).flatMap(([id, entry]) => {
    if (!entry?.job || entry.status === 'Closed') return [];
    const due = followUpState(entry, today);
    const changed = listingReviews.get(id)?.state === 'changed';
    let action;
    if (due === 'overdue' || due === 'today') action = {
      kind:'followup', priority:due === 'overdue' ? 0 : 1,
      label:due === 'overdue' ? 'Follow-up overdue' : 'Follow-up due today',
      detail:entry.followUp.action || 'Review your scheduled follow-up.', date:entry.followUp.date
    };
    else if (changed) action = { kind:'listing', priority:2, label:'Review listing changes', detail:'A recent provider observation differs from your saved snapshot.' };
    else if (entry.status === 'Preparing' || entry.status === 'Saved') action = {
      kind:'prepare', priority:entry.status === 'Preparing' ? 3 : 4,
      label:'Prepare application', detail:entry.status === 'Preparing' ? 'Continue your application draft.' : 'Review the source and prepare your materials.'
    };
    else if (entry.status === 'Interview') action = { kind:'prepare', priority:5, label:'Prepare interview', detail:'Open the application kit for interview notes.' };
    else if (due === 'upcoming') action = { kind:'followup', priority:6, label:'Upcoming follow-up', detail:entry.followUp.action || 'Review your scheduled follow-up.', date:entry.followUp.date };
    else if (entry.status === 'Applied' || entry.status === 'Offer') action = {
      kind:'followup', priority:7, label:'Set a follow-up', detail:'No follow-up date is scheduled.'
    };
    return action ? [{ id, title:entry.job.title, company:entry.job.company, ...action }] : [];
  }).sort((a, b) => a.priority - b.priority || (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id));
}
