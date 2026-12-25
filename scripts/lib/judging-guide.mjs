// References point to reviewed milestone IDs in the generated PDF.
export const judgingGuide = [
  { criterion:'Lifecycle coverage and depth', weight:30, evidence:['152-source-recovery-automation','154-expiry-browser-regression'],
    note:'Follow the source recovery decision through automation and the expiry regression. Stage counts alone do not establish depth.' },
  { criterion:'Codex capability use and fit', weight:25, evidence:['157-production-build-verification','163-queue-review-high'],
    note:'Production verification and a read-only review have distinct purposes. A tool call alone does not prove success.' },
  { criterion:'Model and reasoning-effort discipline', weight:20, evidence:['162-queue-review-low','163-queue-review-high'],
    note:'Compare observed settings, usage and findings on the same revision. One run per setting cannot establish general superiority.' },
  { criterion:'Working result and engineering craft', weight:15, evidence:['159-resume-profile-guard','160-backup-integrity','161-application-action-queue'],
    note:'Check the regression and browser evidence alongside the live project. Automated checks do not measure human usability.' },
  { criterion:'Problem worth solving and originality', weight:10, evidence:['158-employer-concentration','161-application-action-queue'],
    note:'Inspect the source-linked decision workflow and its limits. Market overlap and unmeasured user outcomes remain relevant.' }
];

export function validateJudgingGuide(records) {
  const ids = new Set(records.map(record => record.id));
  for (const row of judgingGuide) for (const id of row.evidence) {
    if (!/^[a-z0-9-]+$/.test(id) || !ids.has(id)) throw new Error('Missing judging guide milestone: ' + id);
  }
  return judgingGuide;
}
