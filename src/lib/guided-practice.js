// Original, self-reviewed exercises. These do not certify a skill.
export const GUIDED_PRACTICE = [
  { id:'guide:python', skill:'Python', title:'Validate an import batch',
    prompt:'A CSV import contains amounts [12, "bad", 0, -3, 8]. Write a Python approach that keeps nonnegative numbers, reports invalid rows and preserves their positions.',
    checklist:['Handle nonnumeric values without crashing', 'Keep zero and reject negative values', 'Report original row positions'] },
  { id:'guide:pandas', skill:'Pandas', title:'Summarize support tickets',
    prompt:'A DataFrame has columns team, minutes and status. Write a Pandas approach to calculate mean minutes per team for closed tickets, including a plan for missing minutes.',
    checklist:['Filter to closed tickets', 'Group by team and calculate the mean', 'Explain how missing values affect the result'] },
  { id:'guide:excel', skill:'Excel', title:'Reconcile two lists',
    prompt:'Sheet A has order IDs in A2:A6 and amounts in B2:B6. Sheet B has IDs in D2:D6 and amounts in E2:E6. Draft formulas to flag missing IDs and mismatched amounts.',
    checklist:['Look up the matching order ID', 'Handle missing IDs explicitly', 'Compare amounts and flag differences'] },
  { id:'guide:research', skill:'Research', title:'Evaluate a survey claim',
    prompt:'A team claims satisfaction rose from 60% to 75% after a redesign. The first survey had 200 responses and the second 40. Outline a review of the claim and the evidence you would request.',
    checklist:['Identify sample-size and selection concerns', 'Request comparable questions and sampling methods', 'Separate observed change from causal claims'] },
  { id:'guide:crm', skill:'CRM', title:'Clean a contact pipeline',
    prompt:'A synthetic CRM has two contacts with the same email, conflicting owners and different last-contact dates. Describe a safe review and merge process.',
    checklist:['Identify the duplicate and conflicting fields', 'Check ownership before merging', 'Preserve activity history and record the decision'] },
  { id:'guide:cicd', skill:'CI/CD', title:'Review a failed release',
    prompt:'A deployment passes unit tests but fails a smoke check. Describe the pipeline gates, rollback decision and evidence needed before retrying.',
    checklist:['Stop promotion after the failed check', 'Identify a safe rollback or recovery path', 'Specify a verification step before retrying'] }
];

export const guidedTask = id => GUIDED_PRACTICE.find(task => task.id === id);
