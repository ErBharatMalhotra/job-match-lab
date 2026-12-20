export const JOB_FIELDS = [
  'Technology', 'Design & Creative', 'Marketing & Content', 'Sales & Business Development',
  'Customer Support', 'Finance & Accounting', 'People & HR', 'Operations & Administration',
  'Product & Project', 'Healthcare', 'Education', 'Legal & Compliance',
  'Engineering & Manufacturing', 'Logistics & Supply Chain', 'Science & Research',
  'Languages & Translation', 'Other'
];

// Classify the role title first. Source categories provide a fallback for
// uncommon titles, and unrecognized roles remain searchable under Other.
const rules = [
  [/\b(?:mlops|full[ -]?stack|front[ -]?end|back[ -]?end|software|platform|support|systems?) engineer\b|\b(?:erp|systems?) (?:system )?administrator\b/i, 'Technology'],
  [/\b(?:mechanical|industrial|civil|electrical|hardware|production|aec) (?:design )?engineer\b|\bdesign engineer\b/i, 'Engineering & Manufacturing'],
  [/\b(?:astronomy|astrophysics|computational biologist)\b/i, 'Science & Research'],
  [/\b(?:art direction|art director)\b/i, 'Design & Creative'],
  [/\b(?:finanzas|contabilidad)\b/i, 'Finance & Accounting'],
  [/\b(?:advanced support lead|support lead)\b/i, 'Customer Support'],
  [/\b(customer (?:support|success|service|care|experience|advocacy)|technical support|help\s?desk|support (?:specialist|agent|representative)|call cent(?:er|re))\b/i, 'Customer Support'],
  [/\b(translation|translator|translat(?:ion|or|ing)|localization|localisation|linguist|language reviewer|reviser|interpreter)\b/i, 'Languages & Translation'],
  [/\b(marketing|marketer|copywriter|copywriting|writer|editor|content (?:writer|editor|manager|creator|strategist|reviewer)|seo|social media|communications|public relations|growth marketer)\b/i, 'Marketing & Content'],
  [/\b(sales|account executive|business development|account manager|revenue operations|salesforce administrator|channel manager|partner manager)\b/i, 'Sales & Business Development'],
  [/\b(recruit(?:er|ing|ment)|human resources|people (?:operations|partner|manager)|talent (?:acquisition|partner)|hr)\b/i, 'People & HR'],
  [/\b(accountant|accounting|bookkeep(?:er|ing)|finance|financial|payroll|auditor|treasury|investment|portfolio manager|actuary|underwriting|underwriter)\b/i, 'Finance & Accounting'],
  [/\b(legal|lawyer|counsel|paralegal|compliance|attorney|privacy officer)\b/i, 'Legal & Compliance'],
  [/\b(healthcare|clinical|nurse|nursing|physician|medical|therapist|pharmacist|patient care|health care|physiologist|cardiac|pulmonary|rehab)\b/i, 'Healthcare'],
  [/\b(teacher|teaching|educator|lecturer|tutor|curriculum|instructional designer|education|professor|trainer|training specialist)\b/i, 'Education'],
  [/\b(supply chain|logistics|procurement|warehouse|transportation|purchasing)\b/i, 'Logistics & Supply Chain'],
  [/\b(industrial engineer|mechanical engineer|civil engineer|manufacturing|electrical engineer|hardware engineer|production engineer)\b/i, 'Engineering & Manufacturing'],
  [/\b(research scientist|researcher|research analyst|research associate|scientific|scientist|biologist|chemist|laboratory|physics|epidemiolog\w*)\b/i, 'Science & Research'],
  [/\b(design(?:er|ing)?|illustrator|animator|creative|video editor|art director|photographer|motion graphics)\b/i, 'Design & Creative'],
  [/\b(product manager|product owner|product analyst|product specialist|project manager|project coordinator|program manager|program coordinator|scrum master|product management|project management)\b/i, 'Product & Project'],
  [/\b(software|developer|devops|cloud|cybersecurity|security engineer|information security|data (?:science|scientist|analyst|engineer)|machine learning|artificial intelligence|ai (?:architect|engineer|specialist|trainer|data rater)|frontend|backend|full.stack|platform engineer|systems administrator|it (?:support|manager)|technology)\b/i, 'Technology'],
  [/\b(operations|administrat(?:or|ive|ion)|executive assistant|office manager|virtual assistant)\b/i, 'Operations & Administration'],
  [/\b(engineer|engineering)\b/i, 'Engineering & Manufacturing']
];

export function classifyField(title = '', category = '') {
  for (const text of [title, category]) {
    const match = rules.find(([pattern]) => pattern.test(String(text || '')));
    if (match) return match[1];
  }
  return 'Other';
}

export function jobField(job) {
  return JOB_FIELDS.includes(job.field) ? job.field : classifyField(job.title, job.category);
}
