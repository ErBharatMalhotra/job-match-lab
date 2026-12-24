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
  [/\b(?:mlops|full[ -]?stack|front[ -]?end|back[ -]?end|software|platform|support|systems?) engineer\b|\b(?:erp|systems?) (?:system )?administrator\b|\b(?:gis|gpu programmer|programmer|programming language|systems programming|adversary emulation|information systems|erp solutions?|cyber security|solutions? architect)\b/i, 'Technology'],
  [/\b(?:mechanical|industrial|civil|electrical|hardware|production|aec) (?:design )?engineer\b|\bdesign engineer\b|\b(?:embedded systems?|robotics specialist|electronics and embedded systems)\b/i, 'Engineering & Manufacturing'],
  [/\b(?:astronomy|astrophysics|computational biologist)\b/i, 'Science & Research'],
  [/\b(?:art direction|art director)\b/i, 'Design & Creative'],
  [/\b(?:finanzas|contabilidad)\b/i, 'Finance & Accounting'],
  [/\b(?:advanced support lead|support lead)\b/i, 'Customer Support'],
  [/\b(customer (?:support|success|service|care|experience|advocacy)|client success|technical support|help\s?desk|support (?:specialist|agent|representative)|call cent(?:er|re))\b/i, 'Customer Support'],
  [/\b(translation|translator|translat(?:ion|or|ing)|localization|localisation|linguist|linguistic|language (?:reviewer|evaluator)|reviser|interpreter|voice recording participant)\b/i, 'Languages & Translation'],
  [/\b(?:video|film) editor\b/i, 'Design & Creative'],
  [/\b(marketing|marketer|copywriter|copywriting|writer|editor|content (?:writer|editor|manager|creator|strategist|reviewer)|seo|social media|influenc\w*|communications|public relations|growth marketer)\b/i, 'Marketing & Content'],
  [/\b(insurance broker|accounts? payable|deal desk|accountant|accounting|bookkeep(?:er|ing)|finance|financial|payroll|auditor|treasury|investment|portfolio management|portfolio manager|actuary|underwriting|underwriter)\b/i, 'Finance & Accounting'],
  [/\b(inside broker|associate broker|broker|partnerships? (?:manager|lead|director|specialist|executive)|key account|enterprise account|revenue ops|revops|sales|account executive|business development|account manager|revenue operations|salesforce administrator|channel manager|partner manager)\b/i, 'Sales & Business Development'],
  [/\b(recruit(?:er|ing|ment)|human resources|people (?:operations|partner|manager)|talent (?:acquisition|partner)|leave specialist|compensation partner|hr)\b/i, 'People & HR'],
  [/\b(legal|lawyer|counsel|paralegal|compliance|attorney|privacy officer)\b/i, 'Legal & Compliance'],
  [/\b(healthcare|public health|clinical|nurse|nursing|physician|medical|therapist|pharmacist|patient care|health care|physiologist|cardiac|pulmonary|rehab)\b/i, 'Healthcare'],
  [/\b(teacher|teaching|educator|lecturer|tutor|instructor|programming instructor|adjunct faculty|early childhood|curriculum|instructional designer|education|professor|trainer|training specialist)\b/i, 'Education'],
  [/\b(supply chain|logistics|procurement|warehouse|transportation|purchasing)\b/i, 'Logistics & Supply Chain'],
  [/\b(industrial engineer|mechanical engineer|civil engineer|manufacturing|electrical engineer|hardware engineer|production engineer)\b/i, 'Engineering & Manufacturing'],
  [/\b(research scientist|researcher|research analyst|research associate|scientific|scientist|biologist|chemist|laboratory|physics|epidemiolog\w*)\b/i, 'Science & Research'],
  [/\b(grafikdesigner|design(?:er|ing)?|illustrator|animator|creative|video editor|art director|photographer|motion graphics)\b/i, 'Design & Creative'],
  [/\b(product manager|product owner|product analyst|product specialist|product builder|project manager|project coordinator|program(?:me)? manager|program coordinator|engagement manager|transformation manager|scrum master|product management|project management|product)\b/i, 'Product & Project'],
  [/\b(software|developer|devops|cloud|cybersecurity|security engineer|information security|data (?:science|scientist|analyst|engineer)|machine learning|artificial intelligence|ai (?:architect|engineer|specialist|trainer|data rater)|frontend|backend|full.stack|platform engineer|systems administrator|it (?:support|manager)|technology)\b/i, 'Technology'],
  [/\b(operations|administrat(?:or|ive|ion)|executive assistant|office manager|virtual assistant|scheduling coordinator|process excellence)\b/i, 'Operations & Administration'],
  [/\b(engineer|engineering)\b/i, 'Engineering & Manufacturing']
];

const normalizeFieldText = value => String(value || '').normalize('NFKC').replace(/[_/-]+/g, ' ').replace(/\s+/g, ' ').trim();

export function classifyField(title = '', category = '', source = '') {
  const normalizedTitle = normalizeFieldText(title);
  const titleMatch = rules.find(([pattern]) => pattern.test(normalizedTitle));
  if (titleMatch) return titleMatch[1];

  const normalizedCategory = normalizeFieldText(category);
  // RemoteJobs.org's Programming and Cyber Security category names are
  // explicit technical taxonomies. Other feeds use broader Programming labels
  // for roles such as account management, so their category alone is ambiguous.
  if (source === 'RemoteJobs.org' && /^(programming|cyber security)$/i.test(normalizedCategory))
    return 'Technology';

  const categoryMatch = rules.find(([pattern]) => pattern.test(normalizedCategory));
  if (categoryMatch) return categoryMatch[1];
  return 'Other';
}

export function jobField(job) {
  if (JOB_FIELDS.includes(job.field) && job.field !== 'Other') return job.field;
  return classifyField(job.title, job.category, job.source);
}
