import { COMPANY_PATHS, STAGE_LABELS } from './company-paths.js';

const choice = (prompt, options, correct, explanation) => ({ type:'choice', prompt, options, correct, explanation });
const written = (prompt, ...rubric) => ({ type:'written', prompt, rubric });
const reflect = prompt => ({ type:'reflection', prompt });
const preference = (prompt, first, second, explanation) => ({
  type:'preference', prompt, options:[first, second], explanation
});

// Original practice tasks, shared across suggested paths. The role exercise is
// authored separately for each company. These are not employer test items.
export const EXERCISES = {
  numeric:[
    choice('A team resolves 84 of 120 tickets. What percentage did it resolve?', ['60%','70%','75%','84%'], 1,'84 divided by 120 is 0.70.'),
    choice('A budget rises from 800 to 920. What is the percentage increase?', ['12%','15%','20%','25%'],1,'The increase of 120 divided by 800 is 15%.'),
    choice('Three shifts handle 36, 48 and 60 requests. What is the mean per shift?', ['44','46','48','52'],2,'The total is 144 across three shifts, giving 48.'),
    choice('A team spends 45% of a 2,400-unit budget. How much remains?', ['1,080','1,320','1,440','1,560'],1,'55% of 2,400 is 1,320.'),
    choice('Two teams complete 24 and 36 tasks in a 2:3 ratio. How many tasks do they complete together?', ['48','54','60','72'],2,'24 plus 36 is 60.'),
    choice('A service resolves 72 of 90 cases in week one and 90 of 120 in week two. Which resolution rate is higher?', ['Week one','Week two','Equal','Cannot be calculated'],0,'The rates are 80% and 75%, respectively.')
  ],
  logic:[
    choice('A must happen before C. B must happen after C. Which order is valid?', ['B, A, C','A, C, B','C, B, A','A, B, C'],1,'A precedes C, which precedes B.'),
    choice('All approved requests have a reference. Request R has a reference. What follows?', ['R is approved','R is rejected','Approval of R is unknown','R has no reference'],2,'A reference is necessary for approval, but does not prove approval.'),
    choice('Five people stand in a line. K is first, M is last, and L is immediately after K. Which position must L occupy?', ['Second','Third','Fourth','Fifth'],0,'The position immediately after the first is second.'),
    choice('Every audit needs approval. An audit lacks approval. What follows from the rule?', ['It cannot be a compliant audit','It is automatically complete','It was approved earlier','No rule applies'],0,'The stated requirement is unmet.'),
    choice('A task needs both X and Y. X finishes at 11:00 and Y at 13:00. When can the task start at the earliest?', ['11:00','12:00','13:00','14:00'],2,'Both dependencies must finish, so the earliest start is 13:00.'),
    choice('Find the next number in the sequence 3, 6, 12, 24, __.', ['30','36','48','72'],2,'Each term doubles.')
  ],
  english:[
    written('Write a professional email asking a client to confirm a meeting moved from 10:00 to 14:00 UTC.', 'State the new time and zone','Use a clear subject and polite tone','Ask for confirmation'),
    written('Rewrite this update for a client in two sentences: “Stuff broke. We are looking.”', 'Describe the issue in clear language','Explain the next action','Give a realistic update time without inventing a resolution'),
    written('Write a short handoff explaining that a report is delayed because one data file is missing.', 'Name the missing input','Explain the impact','Identify the next owner or action'),
    choice('Which sentence is grammatically correct?', ['The files is ready.','The files are ready.','The files be ready.','The files am ready.'],1,'The plural subject “files” takes “are”.'),
    choice('Which message makes the deadline clearest?', ['Send it soon.','Send it when possible.','Please send the draft by 16:00 UTC today.','We need the thing later.'],2,'A specific deliverable, time and zone reduce ambiguity.'),
    choice('A client wrote “Please confirm receipt, but wait for approval before publishing.” What should you do?', ['Publish immediately','Confirm receipt and wait for approval','Reject the request','Wait without replying'],1,'The client requested acknowledgement and an approval gate.')
  ],
  judgment:[
    choice('A client needs a report today. A source file is missing and the deadline is in an hour. What is the best first action?', ['Invent the missing figures','Notify the owner and offer a scoped update','Wait until the deadline','Send the old report as current'],1,'Make the gap visible and agree on a useful, accurate update.'),
    choice('Two tasks are urgent. One blocks a customer from using the service; the other is a cosmetic issue. What should you do?', ['Prioritize the outage and communicate the delay','Work on the cosmetic issue first','Ignore both until a manager responds','Mark both complete'],0,'Customer impact supports prioritizing the outage while communicating the trade-off.'),
    choice('A colleague asks for a customer password to investigate an issue. What is the best response?', ['Send it in a private chat','Share only a screenshot of it','Use the approved access or escalation process','Post it in the team channel'],2,'Approved access protects the customer and preserves accountability.')
  ],
  reflection:[
    preference('When starting an unfamiliar task, which approach usually fits you better?', 'Explore independently first','Discuss the approach with a teammate first',
      'Independent exploration can build context. Early discussion can surface assumptions. Either can work depending on the task.'),
    preference('When collaborating across time zones, which update style do you prefer?', 'Detailed written updates','Short calls when schedules overlap',
      'Written updates support asynchronous work. Calls can help resolve ambiguity quickly.'),
    reflect('When priorities change suddenly, how do you usually respond? Describe an example and a preference you would communicate to a teammate.'),
    reflect('Do you prefer to investigate independently or ask for input early? Describe when each approach helps you.'),
    reflect('How do you like to receive feedback? Describe a recent example and what you learned.')
  ],
  coding:[
    written('Given a list of IDs, describe how to return each ID once in its original order.', 'Track seen IDs','Preserve first occurrence order','Discuss empty and repeated inputs'),
    written('Describe an efficient way to find the largest three values in a long stream.', 'Keep at most three candidates','Explain the update rule','Discuss duplicate values or ties'),
    written('A retry can submit the same order twice. Describe a code-level safeguard and a test.', 'Use a stable request identifier','Make the write atomic or unique','Test a repeated request')
  ],
  design:[
    written('Design a notification service that retries failed deliveries. Outline components and failure handling.', 'Identify queue and delivery worker','Handle retries and duplicates','Discuss monitoring or dead letters'),
    written('Design a shared document editor used on slow connections. Explain one conflict strategy.', 'Describe version tracking','Explain conflict handling','Consider offline recovery'),
    written('A dashboard becomes slow as data grows. Propose an investigation and improvement.', 'Measure the bottleneck','Propose a targeted change','Verify with representative data')
  ],
  case:[
    written('A service costs 500 units per month and saves 80 units each week. Outline a business case and its assumptions.', 'Compare costs and benefits on the same time basis','State assumptions about weeks and adoption','Identify an unmeasured risk'),
    written('A team must choose between faster delivery and a lower defect rate. Explain how you would decide.', 'Define the outcome and constraints','Compare evidence for both options','Propose a reversible test'),
    written('A pilot improves conversion but increases support contacts. Recommend a next step.', 'Consider both measures','Check sample and time period','Set a decision rule for a follow-up')
  ],
  sql:[
    choice('A table has 100 rows and 20 NULL values in column amount. What does COUNT(amount) return?', ['20','80','100','120'],1,'COUNT(column) excludes NULL values.'),
    choice('Which join keeps every customer even when they have no orders?', ['INNER JOIN from customers to orders','LEFT JOIN from customers to orders','CROSS JOIN','A join filtered to non-NULL order IDs'],1,'A left join retains unmatched rows from the left table.'),
    choice('Which clause filters groups after aggregation?', ['WHERE','ORDER BY','HAVING','SELECT'],2,'HAVING filters aggregated groups.')
  ],
  research:[
    written('Find three suppliers for a fictional office order. Explain how you would verify cost and availability without sharing customer data.', 'Define comparable requirements','Check primary supplier information','Record date, total cost and uncertainty'),
    written('A client asks for a competitor summary. Outline a reliable research plan.', 'Define the comparison criteria','Prefer primary sources and record links','Separate observations from assumptions'),
    written('A report cites an impressive percentage without a denominator. Explain how you would verify it.', 'Find the original source','Check denominator and date','Flag unresolved uncertainty')
  ],
  interview:[
    written('Describe a time you handled competing priorities. Structure your answer around the situation, your action and the result.', 'Give a specific situation','Explain your own actions','Describe the result and learning'),
    written('Describe a disagreement at work or in a project. Explain how you reached a decision.', 'Describe the disagreement fairly','Explain how evidence informed the decision','Share the outcome and reflection'),
    written('Describe a mistake you made and how you prevented it from recurring.', 'Own a specific mistake','Explain the correction','Describe a lasting improvement')
  ]
};

function roleExercise(path, type) {
  const context = path.name + ' · ' + path.role.trim() + '. Scenario: ' + path.brief + ' ';
  const tasks = {
    numeric:['Identify the quantities needed to make the decision and calculate a relevant measure where possible.',
      'Use the correct denominator','Show the calculation and units','Identify any missing data'],
    logic:['List the known constraints and explain which conclusions follow.',
      'Separate facts from assumptions','Check the order or dependency','Flag a conclusion that needs more evidence'],
    english:['Write a concise update to the person responsible for the next step.',
      'State the situation accurately','Use clear professional language','Give a specific next action'],
    judgment:['Describe your first action and explain the trade-off.',
      'Identify the main impact','Choose a proportionate action','Communicate or escalate uncertainty'],
    reflection:['Reflect on how you prefer to work in a situation like this. What would help you collaborate effectively?'],
    coding:['Outline an algorithm or diagnostic approach and a boundary test.',
      'State the input and expected output','Explain the main approach','Include a boundary or failure test'],
    design:['Propose a design or investigation plan and explain how you would validate it.',
      'Identify the user or system need','Describe a concrete approach','Explain a trade-off and validation'],
    case:['Structure the problem, compare options and make a recommendation.',
      'Define the objective','Use the available evidence','State assumptions and next steps'],
    sql:['Describe the tables and a query you would use to investigate this situation.',
      'Identify relevant tables and keys','Explain joins or filters','Check for missing or duplicate rows'],
    research:['Outline how you would verify the information needed for the role exercise.',
      'Define the information needed','Identify primary sources','Record dates and unresolved gaps'],
    interview:['Prepare a short experience answer connected to this situation. Use a real example or a clearly labeled hypothetical.',
      'Describe the situation','Explain your own actions','State the result and learning']
  };
  if (type === 'reflection') return reflect(context + tasks[type][0]);
    const [prompt, ...rubric] = tasks[type];
  return written(context + prompt, ...rubric);
}

export function getCompanyStages(path) {
  const types = path.stages.includes('reflection') ? path.stages : [...path.stages, 'reflection'];
  return [...types, 'capstone'].map((type, stageIndex) => {
    if (type === 'capstone') return { type, label:STAGE_LABELS[type], tasks:[{
      type:'written', prompt:path.brief + ' ' + path.task, rubric:path.rubric
    }] };
    const bank = EXERCISES[type];
    const pathIndex = COMPANY_PATHS.findIndex(item => item.id === path.id);
    const offset = (pathIndex + stageIndex) % bank.length;
    return { type, label:STAGE_LABELS[type], optional:type === 'reflection', tasks:[bank[offset], roleExercise(path, type)] };
  });
}
