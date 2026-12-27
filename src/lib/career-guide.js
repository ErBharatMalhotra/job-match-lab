import { JOB_FIELDS, jobField } from './fields.js';
import { locationStatus, simulationSkills, safeUrl } from './matching.js';
import { postingFreshness } from './freshness.js';

// Editorial practice examples, not occupational forecasts or verified role maps.
// Each row gives a searchable skill, a task, a human decision and an original scenario.
const examples = [
  ['SQL','draft a data query','check whether the numbers answer the business question','A report shows fewer orders after a database change.',[['data|orders|report','Name the data to check'],['compare|before|after|baseline','Compare with a baseline'],['verify|test|check|validate','Verify the result']]],
  ['Figma','draft a screen layout','choose a design that works for the people using it','A checkout redesign looks attractive but users cannot find the payment button.',[['user|customer|people','Consider the user'],['test|observe|research','Test the design'],['button|checkout|payment','Address the specific issue']]],
  ['Copywriting','draft campaign copy','decide what is accurate and appropriate for the audience','A campaign promises results the product cannot guarantee.',[['claim|promise|accurate|evidence','Check the claim'],['audience|customer|reader','Consider the audience'],['revise|edit|remove|rewrite','Revise the copy']]],
  ['Negotiation','draft a sales follow-up','negotiate a fair agreement and earn trust','A buyer wants a discount that exceeds your approval limit.',[['budget|discount|price','Identify the price issue'],['approve|approval|manager|limit','Respect approval limits'],['offer|option|alternative|trade','Offer an alternative']]],
  ['Customer support','draft a support reply','handle an unusual complaint and take responsibility','A customer says they were charged twice and wants an answer today.',[['charge|billing|payment','Acknowledge the billing issue'],['check|verify|investigate|review','Check the charge'],['update|today|timeline|hour|follow','Give a next step or update time']]],
  ['Accounting','draft a reconciliation summary','investigate discrepancies and approve corrections','An invoice total differs from the payment record.',[['invoice|payment|total','Identify the discrepancy'],['compare|check|reconcile|verify','Reconcile records'],['approve|review|document|escalate','Document or escalate']]],
  ['Recruiting','draft a job description','assess evidence fairly and explain a hiring decision','Two applicants have different backgrounds for the same role.',[['criteria|requirements|role','Use role criteria'],['evidence|experience|example','Compare evidence'],['fair|bias|consistent|same','Apply a consistent process']]],
  ['Administration','draft a meeting schedule','resolve conflicting needs and confirm commitments','Two urgent meetings need the same room and time.',[['conflict|overlap|room','Identify the conflict'],['priority|urgent|importance','Set a priority'],['confirm|contact|reschedule|notify','Confirm the change']]],
  ['Project management','draft a status update','resolve trade-offs with stakeholders','A dependency slips while the launch date stays fixed.',[['dependency|delay|late','Identify the dependency'],['risk|impact|trade','Explain the risk'],['owner|agree|check-in|confirm','Name an owner or check-in']]],
  ['Clinical research','summarize study notes','review evidence and escalate safety concerns','A study summary omits an adverse event reported in the notes.',[['event|safety|adverse','Identify the safety issue'],['verify|check|source|review','Check the source'],['escalate|report|notify|protocol','Follow the reporting process']]],
  ['Teaching','draft a lesson outline','adapt instruction to a learner’s needs','A learner understands the example but cannot apply the concept alone.',[['learner|student|understand','Identify the learning gap'],['practice|example|exercise','Offer practice'],['check|assess|feedback','Check understanding']]],
  ['Compliance','draft a policy summary','interpret ambiguous evidence and escalate decisions','A supplier has not provided a required compliance document.',[['document|evidence|missing','Identify missing evidence'],['policy|requirement|rule','Check the requirement'],['escalate|review|request|hold','Request or escalate']]],
  ['Quality assurance','draft a test checklist','investigate a defect and judge release risk','A remote monitoring dashboard shows inconsistent readings.',[['reading|data|sensor','Identify the inconsistency'],['test|verify|check|reproduce','Verify the problem'],['risk|escalate|report|owner','Communicate the risk']]],
  ['Supply chain','draft a shipment update','negotiate a response to a supply disruption','A shipment is delayed and a customer needs a delivery estimate.',[['delay|shipment|delivery','Explain the delay'],['alternative|option|supplier','Explore alternatives'],['confirm|update|notify','Confirm the next update']]],
  ['Research','summarize study findings','challenge assumptions and assess the quality of evidence','Two studies report conflicting results on the same question.',[['study|studies|results','Identify the conflict'],['method|sample|evidence','Compare study methods'],['uncertain|uncertainty|limit|further','State limitations']]],
  ['Translation','draft a translation','resolve cultural ambiguity with the client','A literal translation changes the tone of a customer notice.',[['tone|meaning|context','Identify the tone issue'],['audience|customer|reader','Consider the audience'],['revise|review|confirm','Review the wording']]],
  ['', 'draft a routine summary','check assumptions and take responsibility for a decision','A colleague receives an unclear request with a short deadline.',[['clarify|question|ask','Clarify the request'],['priority|deadline|time','Identify the constraint'],['confirm|agree|next','Agree on a next step']]]
];

export const GUIDE_CATEGORIES = Object.fromEntries(JOB_FIELDS.map((field, i) => {
  const [skill, task, judgment, scenario, checks] = examples[i];
  return [field, { field, skill, task, judgment, scenario, checks }];
}));

export const SAMPLE_ANSWERS = [
  'Check the report data against the baseline before the change. Verify the order totals with a test query.',
  'Observe a user at checkout. Test whether they can find the payment button before revising the layout.',
  'Check the promise against product evidence. Consider the audience and rewrite the claim accurately.',
  'Check the discount limit and ask for approval. Offer an alternative within the budget.',
  'I understand the payment was charged twice. I will check the billing record and follow up with an update today.',
  'Compare the invoice and payment total. Verify the difference and document it for review.',
  'Use the same role criteria for both applicants. Compare evidence of experience fairly.',
  'Identify the room conflict. Set a priority, contact both owners and confirm the new time.',
  'The dependency is delayed. Explain the launch risk, name an owner and confirm the next check-in.',
  'Verify the adverse event against the source and report it using the safety protocol.',
  'Ask the student to try a new practice exercise. Check understanding and give feedback.',
  'Check the policy requirement. Request the missing document and escalate if it remains unavailable.',
  'Check the sensor readings and reproduce the issue. Report the release risk to the owner.',
  'Explain the shipment delay. Ask the supplier about an alternative and confirm the next update.',
  'Compare the study methods and sample sizes. State the uncertainty in the conflicting results.',
  'Review the meaning and tone for the audience. Confirm the revised wording with the client.',
  'Ask a clarifying question about the deadline. Agree on the priority and confirm the next step.'
];

// Editorial links to skills used in the example human decision. They do not
// measure exposure, replace occupational research, or establish proficiency.
const decisionSkills = ['Quality assurance', 'UX research', 'Copywriting', 'Negotiation',
  'Customer service', 'Accounting', 'Recruiting', 'Administration', 'Project management',
  'Clinical research', 'Teaching', 'Compliance', 'Quality assurance', 'Supply chain',
  'Research', 'Translation', ''];
JOB_FIELDS.forEach((field, i) => { GUIDE_CATEGORIES[field].decisionSkill = decisionSkills[i]; });

export function evaluateScenario(field, answer) {
  const example = Object.hasOwn(GUIDE_CATEGORIES, field) ? GUIDE_CATEGORIES[field] : null;
  if (!example) return null;
  const words = String(answer || '').toLowerCase().match(/[a-z]+/g) || [];
  return example.checks.map(([terms, label]) => ({ label,
    detected: words.some(word => terms.split('|').includes(word)) }));
}

export function careerGuidance(jobs, profile, { field = 'Other', priority = 'balanced', hours = 10, assumeAssistance = true, now = Date.now() } = {}) {
  if (!JOB_FIELDS.includes(field)) field = 'Other';
  const category = GUIDE_CATEGORIES[field];
  const known = new Set(profile.skills || []), seen = new Set();
  const rows = [];
  for (const job of jobs || []) {
    if (!job.id || seen.has(job.id)) continue;
    seen.add(job.id);
    if (postingFreshness(job, now) !== 'recent' || locationStatus(job.location, profile.country) !== 'supported' || !safeUrl(job.url)) continue;
    const skills = [...new Set(simulationSkills(job))];
    if (skills.length) rows.push({ job, skills, field: jobField(job) });
  }
  const inField = rows.filter(row => row.field === field);
  const candidates = new Map();
  for (const row of rows) for (const skill of row.skills) {
    if (known.has(skill)) continue;
    const key = row.field + '\0' + skill;
    if (!candidates.has(key)) candidates.set(key, { field: row.field, skill, matches: [], overlap: 0 });
    const item = candidates.get(key);
    item.matches.push(row.job);
    item.overlap += row.skills.filter(s => known.has(s)).length / row.skills.length;
  }
  const budget = Math.max(0, Math.min(1000, Number(hours) || 0));
  const ranked = [...candidates.values()].map(item => ({ ...item,
    type: item.field === field ? 'grow' : 'explore',
    fit: item.overlap / item.matches.length,
    decisionLink: !!assumeAssistance && GUIDE_CATEGORIES[item.field]?.decisionSkill === item.skill,
    // A planning assumption, not a measured time to proficiency.
    practiceHours: 2,
    judgment: GUIDE_CATEGORIES[item.field]?.judgment || GUIDE_CATEGORIES.Other.judgment
  })).filter(item => item.practiceHours <= budget);
  ranked.sort((a,b) => {
    const preferred = x => priority === 'growth' ? x.type === 'grow' : priority === 'explore' ? x.type === 'explore' : false;
    if (preferred(a) !== preferred(b)) return Number(preferred(b)) - Number(preferred(a));
    const score = x => x.fit * 3 + Math.log1p(x.matches.length) + Number(x.type === 'grow') +
      Number(x.decisionLink) * (priority === 'judgment' ? 3 : 1);
    return score(b) - score(a) || a.field.localeCompare(b.field) || a.skill.localeCompare(b.skill);
  });
  const main = ranked[0] || null;
  const alternative = main ? ranked.find(item => item.type !== main.type) || null : null;
  return { category, listings: inField.length, main, alternative, budget };
}
