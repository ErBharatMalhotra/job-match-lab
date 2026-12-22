import { COMPANY_PATHS } from './company-paths.js';
import { EXECUTABLE_TASKS } from './executable-practice.js';

const contexts = ['support','finance','operations','marketing','logistics','research','sales','training','product','quality',
  'billing','retail','analytics','service','planning','content','design','procurement','onboarding','security',
  'education','delivery','inventory','payments','reporting'];
const levels = ['Foundation','Intermediate','Advanced'];
const make = (category, family, index, difficulty, type, prompt, extra = {}) => ({
  id:category + '-' + family + '-' + index, category, family, difficulty, type, prompt, ...extra
});
function numberQuestion(prompt, answer, explanation, unit = '') {
  const rounded = n => Math.round(n * 100) / 100;
  const values = [answer, answer + 2, Math.max(0, answer - 2), answer + 5].map(rounded);
  if (new Set(values).size !== 4) values[2] = answer + 8;
  return { prompt, options:values.map(n => String(n) + unit), correct:0, explanation };
}
const numericFamilies = [
  n => numberQuestion('A team completes ' + (n*3) + ' of 100 requests. What percentage is complete?',n*3,'Divide completed requests by total requests and multiply by 100.','%'),
  n => numberQuestion('A budget rises from 100 to ' + (100+n*2) + ' units. What is the percentage increase?',n*2,'Divide the increase by the original budget and multiply by 100.','%'),
  n => numberQuestion('A shift handles ' + (n*18) + ' cases in 3 hours at a steady rate. How many per hour?',n*6,'Divide the number of cases by 3 hours.'),
  n => numberQuestion('A team allocates ' + (n*7) + ' hours in a 2:5 ratio. How many hours go to the first activity?',n*2,'Divide by 7 total parts, then multiply by 2.'),
  n => numberQuestion('A product costs ' + (n*20) + ' units. A discount of 25% applies. What is the discounted price?',n*15,'The customer pays 75% of the original price.'),
  n => numberQuestion('A process takes ' + (n*9) + ' minutes and is reduced by ' + (n*2) + ' minutes. How many minutes remain?',n*7,'Subtract the time saved from the original duration.'),
  n => numberQuestion('Three batches contain ' + (n*3) + ', ' + (n*6) + ' and ' + (n*9) + ' records. What is the mean batch size?',n*6,'Add the three sizes and divide by 3.'),
  n => numberQuestion('A team earns ' + (n*50) + ' units and spends ' + (n*30+7) + '. What is the profit?',n*20-7,'Profit is revenue minus cost.'),
  n => numberQuestion('A vehicle travels ' + (n*24) + ' km in 2 hours. At the same speed, how far in 5 hours?',n*60,'Divide distance by 2, then multiply the hourly rate by 5.'),
  n => numberQuestion('A box contains ' + (n*2) + ' green and ' + (n*(10-n%5-2)) + ' blue tokens. What percentage are green?',Math.round(200/(10-n%5)),'Divide green tokens by total tokens and multiply by 100. Round to the nearest whole percent.','%')
];
const logicFamilies = [
  n => ({ prompt:'A precedes B, and B precedes C. Which statement must be true? (' + n + ' tasks in the project.)',
    options:['A precedes C','C precedes A','B is last','A is first'], correct:0, explanation:'Precedence is transitive. Other tasks may appear before A or after C.' }),
  n => ({ prompt:'Every approved item has a reference. Item ' + n + ' has a reference. Is it approved?',
    options:['Cannot be determined','Yes, necessarily','No, necessarily','The rule is invalid'], correct:0, explanation:'A reference is necessary for approval, but does not prove approval.' }),
  n => ({ prompt:'In schedule ' + n + ', task A finishes at ' + (8+n%10) + ':00 and task B finishes one hour later. Task C needs both. When can C first start?',
    options:[(9+n%10)+':00',(8+n%10)+':00',(10+n%10)+':00',(7+n%10)+':00'], correct:0, explanation:'C must wait until the later dependency finishes.' }),
  n => ({ prompt:'A sequence starts at ' + n + ' and increases by 3 each step. What is the fifth term?',
    options:[n+12,n+9,n+15,n+6].map(String), correct:0, explanation:'The fifth term is four increments of 3 after the first.' }),
  n => ({ prompt:'A sequence starts at ' + n + ' and doubles twice. What is the third term?',
    options:[n*4,n*2,n*3,n*5].map(String), correct:0, explanation:'Two doublings multiply the first term by 4.' }),
  n => ({ prompt:'All ' + n + ' red records are reviewed. Record R is red. What follows?',
    options:['R is reviewed','R is not reviewed','R is blue','Nothing follows'], correct:0, explanation:'The rule applies to every red record, including R.' }),
  n => ({ prompt:'Exactly one of A and B is true. In case ' + n + ', A is false. What follows?',
    options:['B is true','B is false','Both are false','Both are true'], correct:0, explanation:'Exclusive choice means exactly one statement is true.' }),
  n => ({ prompt:'A queue contains ' + (n+3) + ' items. Three are removed from the front. How many remain?',
    options:[n,n+1,n+2,n+3].map(String), correct:0, explanation:'Removing three from the original count leaves ' + n + '.' }),
  n => ({ prompt:'A rule says if a ticket is urgent, it is flagged. Ticket ' + n + ' is not flagged. Under the rule, can it be urgent?',
    options:['No','Yes','Only if it is flagged','The rule says nothing'], correct:0, explanation:'If the rule holds, an urgent ticket must be flagged.' }),
  n => ({ prompt:'In schedule ' + n + ', A takes 20 minutes. B takes 30 minutes and can run alongside A. C takes 10 minutes and starts after both. How long is the minimum total time?',
    options:['40 minutes','60 minutes','30 minutes','50 minutes'], correct:0, explanation:'The parallel tasks take 30 minutes, followed by 10 minutes for C.' })
];
// Advanced variants require several steps rather than assigning difficulty by
// the size of the numbers in a foundation exercise.
const advancedNumbers = [
  n => numberQuestion('A price of 100 increases by ' + n + '% and then decreases by 20%. What is the final price?',80 + n*0.8,'Multiply 100 by the increase factor, then by 0.8.'),
  n => numberQuestion('A team completes ' + (n*6) + ' tasks in 3 hours. At the same rate, how many tasks in 5 hours after a 20% reduction in capacity?',n*8,'The hourly rate is 2n. Multiply by 5 hours and then by 0.8.'),
  n => numberQuestion('Two batches have ' + n*2 + ' records each and ' + n*3 + ' records respectively. Together with a third batch of ' + n*5 + ', how many records are there?',n*10,'Add the three batch sizes.'),
  n => numberQuestion('A budget of ' + n*100 + ' reserves 15% for testing and spends another ' + n*35 + ' on delivery. What remains?',n*50,'Subtract the testing reserve and delivery cost from the original budget.'),
  n => numberQuestion('A team has ' + n*12 + ' hours. It spends one third on planning and one quarter of the remaining time on review. How many hours remain?',n*6,'After planning 8n hours remain. Review uses 2n hours.'),
  n => numberQuestion('A service handles ' + n*100 + ' requests on Monday and ' + n*200 + ' on Tuesday. Failure rates are 10% and 5% respectively. How many failures in total?',n*20,'Monday and Tuesday each contribute 10n failures.'),
  n => numberQuestion('A supplier quotes ' + n*40 + ' units before a 25% discount. Shipping adds ' + n*5 + ' units. What is the final cost?',n*35,'Discount the price to 30n and add 5n shipping.'),
  n => numberQuestion('A team has ' + n*30 + ' minutes. Review takes 20% of the time. The remaining time is split equally between two tasks. How many minutes per task?',n*12,'Remove 6n minutes for review and divide the remaining 24n by two.'),
  n => numberQuestion('A project earns ' + n*90 + ' units. Costs are ' + n*40 + ' fixed plus 20% of revenue. What is the profit?',n*32,'Subtract fixed costs and 18n variable costs from 90n revenue.'),
  n => numberQuestion('A vehicle travels ' + n*60 + ' km in 3 hours, stops for 1 hour, then travels 2 hours at the same speed. What total distance does it cover?',n*100,'The moving speed is 20n km per hour and the vehicle moves for 5 hours.')
];
const advancedLogic = [
  n => ({ prompt:'In case ' + n + ', A precedes B, C precedes B, and D follows B. Which must be last among these four?', options:['D','A','B','C'], correct:0, explanation:'Both A and C precede B, which precedes D.' }),
  n => ({ prompt:'Rule ' + n + ' says approval requires both review and a signature. A record was reviewed but has no signature. Can it be approved under the rule?', options:['No','Yes','Only if reviewed twice','The signature is irrelevant'], correct:0, explanation:'Both conditions are necessary.' }),
  n => ({ prompt:'In queue ' + n + ', P is before Q, Q before R, and S before P. Which order satisfies all constraints?', options:['S, P, Q, R','P, S, Q, R','S, Q, P, R','S, P, R, Q'], correct:0, explanation:'The constraints form the chain S → P → Q → R.' }),
  n => ({ prompt:'In case ' + n + ', if A is true then B is true. If B is true then C is true. C is false. What follows?', options:['A and B are false','A is true','B is true','A is false but B is true'], correct:0, explanation:'A true would require B and C true. B true would also require C true.' }),
  n => ({ prompt:'Schedule ' + n + ' has A taking 20 minutes, B taking 30 after A, and C taking 40 in parallel with A. D takes 10 after B and C. Minimum duration?', options:['60 minutes','50 minutes','70 minutes','100 minutes'], correct:0, explanation:'A and B take 50 minutes; C finishes at 40. D adds 10.' }),
  n => ({ prompt:'In case ' + n + ', exactly one of A and B is true. C is true only if A is true. C is true. What follows?', options:['A true, B false','A false, B true','A true, B true','Both false'], correct:0, explanation:'C requires A, and exactly one of A and B can be true.' }),
  n => ({ prompt:'Rule ' + n + ' requires every urgent item to be reviewed. No reviewed item is archived. An item is archived. Can it be urgent?', options:['No','Yes','Only if reviewed','The rules allow either'], correct:0, explanation:'An urgent item must be reviewed and therefore cannot be archived.' }),
  n => ({ prompt:'In schedule ' + n + ', X and Y cannot overlap. Z must be after X and before Y. Which order works?', options:['X, Z, Y','Y, Z, X','Z, X, Y','X, Y, Z'], correct:0, explanation:'Z must occur between X and Y.' }),
  n => ({ prompt:'For batch ' + n + ', all flagged records are checked. Some checked records are rejected. Does this prove some flagged records were rejected?', options:['Cannot be determined','Yes, necessarily','No flagged record was rejected','All flagged records were rejected'], correct:0, explanation:'The rejected checked records could be outside the flagged set.' }),
  n => ({ prompt:'In case ' + n + ', A or B must be selected, possibly both. A and C cannot both be selected. C is selected. What must be selected?', options:['B','A','Neither A nor B','Both A and B'], correct:0, explanation:'C rules out A, so B must satisfy the first rule.' })
];
const englishContexts = ['report','invoice','meeting','proposal','schedule','request','brief','draft','update','review',
  'contract','summary','comment','estimate','ticket','message','handoff','plan','budget','agenda','statement','file','record','presentation','diagram'];
const englishFamilies = [
  x => ({ prompt:'Choose the correct sentence about the ' + x + '.', options:['The ' + x + ' is ready.','The ' + x + ' are ready.','The ' + x + ' be ready.','The ' + x + ' am ready.'], correct:0, explanation:'A singular subject takes “is”.' }),
  x => ({ prompt:'Which request gives a precise deadline for the ' + x + '?', options:['Please send the ' + x + ' by 16:00 UTC on Tuesday.','Please send the ' + x + ' soon.','Send it later.','Please send it sometime.'], correct:0, explanation:'The first option specifies the deliverable, time and time zone.' }),
  x => ({ prompt:'Choose the plural form in “The two ' + x + ' are ready.”', options:[x + (x.endsWith('s') ? 'es' : 's'),x,'the ' + x,'a ' + x], correct:0, explanation:'The noun needs its plural form after “two”.' }),
  x => ({ prompt:'The client asks, “Confirm receipt of the ' + x + ', then wait for approval.” What should your reply do?', options:['Confirm receipt and wait for approval','Publish immediately','Ask to cancel the request','Ignore the message'], correct:0, explanation:'Acknowledge receipt and respect the approval step.' }),
  x => ({ prompt:'Which sentence is clearest for a delay to the ' + x + '?', options:['The ' + x + ' is delayed while we verify the data. I will update you at 15:00 UTC.','Things are weird with it.','It is definitely fixed, though we have not checked.','The stuff is delayed for reasons.'], correct:0, explanation:'The first option states the issue and a concrete next update.' }),
  x => ({ prompt:'Which sentence correctly uses the past tense of “send” for the ' + x + '?', options:['I sent the ' + x + ' yesterday.','I send the ' + x + ' yesterday.','I sended the ' + x + ' yesterday.','I sending the ' + x + ' yesterday.'], correct:0, explanation:'“Sent” is the simple past of “send”.' }),
  x => ({ prompt:'A note says “The ' + x + ' is ready, provided Legal approves it.” What does the note mean?', options:['Approval is still a condition','Approval has already happened','The ' + x + ' was cancelled','The note has no condition'], correct:0, explanation:'“Provided” introduces a condition.' }),
  x => ({ prompt:'Which subject line best identifies an action on the ' + x + '?', options:['Review requested: ' + x + ' by Friday','Hello','Important stuff','Update'], correct:0, explanation:'The subject identifies the requested action and deadline.' }),
  x => ({ prompt:'Which sentence uses the correct article before “updated ' + x + '”?', options:['Please review an updated ' + x + '.','Please review a updated ' + x + '.','Please review an the updated ' + x + '.','Please review a the updated ' + x + '.'], correct:0, explanation:'“Updated” begins with a vowel sound, so “an” fits.' }),
  x => ({ prompt:'A colleague writes “I will review the ' + x + ' after the meeting.” When will the review happen?', options:['After the meeting','Before the meeting','During the meeting','The note gives no order'], correct:0, explanation:'“After” places the review later than the meeting.' })
];

const workScenarios = [
  ['A deadline is close and a required source file is missing.','Flag the gap and agree on a scoped update','Invent the missing figures','Wait silently','Make uncertainty visible and agree on a useful update.'],
  ['A customer cannot sign in while a cosmetic issue is also queued.','Prioritize access and communicate the delay','Fix the cosmetic issue first','Close both tickets','Customer impact makes access the priority.'],
  ['A colleague asks for a customer password to diagnose an issue.','Use approved access or escalation','Share the password privately','Post it in the team channel','Use approved access and protect credentials.'],
  ['Two reports disagree on the same metric.','Check definitions and source data','Pick the larger number','Average them without checking','Different definitions or dates may explain the discrepancy.'],
  ['A supplier says a shipment may be late.','Verify alternatives and alert the owner','Promise the original date','Wait until the deadline','Early verified options help the owner plan.'],
  ['A client asks to publish an unapproved draft.','Confirm the approval path before publishing','Publish immediately','Delete the draft','Respect the approval gate while clarifying urgency.'],
  ['A task handoff lacks the steps already tried.','Request a concise handoff with evidence','Repeat every step without checking','Mark the issue solved','A useful handoff prevents duplicate work.'],
  ['A teammate reports a possible data error.','Reproduce it with a small example','Dismiss it because the dashboard looks fine','Change all calculations at once','A small reproduction isolates the problem.'],
  ['Two urgent tasks need the same person.','Compare impact and agree on priority','Assign both as immediate','Hide the conflict','Explicit prioritization makes the trade-off manageable.'],
  ['A customer requests information from another account.','Verify authorization before sharing','Share because the request is urgent','Send the entire account export','Account access requires authorization.'],
  ['A project estimate excludes testing time.','Recalculate with testing and discuss scope','Keep the estimate unchanged','Remove all tests','A realistic estimate includes verification.'],
  ['A chart has a sudden drop after tracking changed.','Check instrumentation and source data','Announce a business decline immediately','Delete the old data','Tracking changes can mimic a real trend.'],
  ['A manager asks for a summary with incomplete evidence.','Share a scoped summary with gaps','Fabricate a final result','Refuse to provide any information','A useful summary can state uncertainty.'],
  ['A release causes repeated timeouts.','Check impact and use the safe rollback plan','Retry indefinitely','Make unrelated changes','Mitigate impact and investigate with evidence.'],
  ['A customer is angry about a delay.','Acknowledge impact and provide a verified next update','Blame another team','Promise an unverified fix','Acknowledge the issue and communicate reliably.'],
  ['A team receives duplicate requests.','Check identifiers and prevent duplicate processing','Process every copy','Delete all requests','Deduplication preserves valid work.'],
  ['A colleague proposes a change with no test plan.','Agree on a small verification plan','Approve without review','Reject without discussing the change','A focused test helps evaluate the change.'],
  ['A meeting has no decision owner.','Clarify the decision and owner','Invite more people without a goal','Assume someone will decide','A named owner and decision clarify the outcome.'],
  ['A source contains confidential customer data.','Use approved access and redact the summary','Share the entire file broadly','Paste it into a public channel','Protect confidential data and share only what is needed.'],
  ['A task depends on a team in another time zone.','Leave a clear asynchronous handoff','Wait without leaving context','Assign it without instructions','Written context supports the next team.'],
  ['A pilot improves speed but increases errors.','Compare both measures against agreed limits','Report speed alone','Roll out everywhere immediately','A decision should account for quality as well as speed.'],
  ['A user reports an accessibility barrier.','Reproduce with the affected interaction and prioritize a fix','Dismiss it because most users succeed','Remove the affected feature without review','Reproduction and impact guide a practical fix.'],
  ['A team discovers an outdated policy link.','Verify the current policy and update the reference','Keep the outdated link indefinitely','Invent a new policy','Use the current authoritative source.'],
  ['A deadline changes after work begins.','Confirm the new priority and communicate dependencies','Assume every task remains urgent','Stop communicating until completion','Replanning requires explicit priorities.'],
  ['A report lists a percentage without its denominator.','Find the denominator and date before interpreting it','Treat it as representative immediately','Remove the number and claim success','A percentage needs context to be meaningful.']
];
const preferences = [
  ['explore independently','discuss with a teammate'],['write a plan first','start with a small prototype'],
  ['receive written feedback','discuss feedback in a call'],['focus on one task at a time','switch between several tasks'],
  ['ask questions early','investigate before asking'],['work from a checklist','adapt as new information arrives'],
  ['share frequent updates','share updates at milestones'],['present a short summary','share detailed notes first'],
  ['seek consensus','make a reversible decision and review'],['practice privately','learn through pairing']
];

export function buildQuestionBank() {
  const bank = [];
  numericFamilies.forEach((family, f) => {
    for (let i = 2; i < 32; i++) {
      const { prompt, ...data } = (i >= 22 ? advancedNumbers[f] : family)(i);
      bank.push(make('Aptitude', f, i, levels[Math.floor((i-2)/10)], 'choice', prompt, data));
    }
  });
  logicFamilies.forEach((family, f) => {
    for (let i = 2; i < 32; i++) {
      const { prompt, ...data } = (i >= 22 ? advancedLogic[f] : family)(i);
      bank.push(make('Logical reasoning', f, i, levels[Math.floor((i-2)/10)], 'choice', prompt, data));
    }
  });
  englishFamilies.forEach((family, f) => englishContexts.forEach((x, i) => {
    const { prompt, ...data } = family(x);
    bank.push(make('English', f, i, f < 3 ? 'Foundation' : f < 7 ? 'Intermediate' : 'Advanced', 'choice', prompt, data));
  }));
  workScenarios.forEach(([scenario, best, second, third, explanation], f) => {
    for (let i = 0; i < 10; i++) bank.push(make('Work scenarios', f, i, f < 8 ? 'Foundation' : f < 17 ? 'Intermediate' : 'Advanced',
      'choice', 'In ' + contexts[i] + ', ' + scenario + ' What is the best first response?',
      { options:[best, second, third], correct:0, explanation }));
  });
  preferences.forEach(([a,b], f) => {
    for (let i = 0; i < 10; i++) bank.push(make('Work preferences', f, i, 'Reflection', 'preference',
      'When working in ' + contexts[i] + ', which approach usually fits you better?',
      { options:[a,b], explanation:'Both approaches can help in different situations. Reflect on when each works for you.' }));
  });
  COMPANY_PATHS.forEach((path, i) => {
    const context = path.name + ' · ' + path.role.trim() + '. ' + path.brief;
    const prompts = [
      [path.task, path.rubric],
      ['Identify the key assumptions and missing information before acting.', ['Separate facts from assumptions','Identify a relevant missing input','Explain how to verify it']],
      ['Prepare a concise handoff with a recommendation and a verification step.', ['State the situation','Recommend a concrete next step','Describe how to verify the result']]
    ];
    prompts.forEach(([prompt, rubric], j) => bank.push(make('Company cases', i, j,
      ['Foundation','Intermediate','Advanced'][j], 'written', context + ' ' + prompt, { rubric, company:path.name })));
  });
  for (const task of EXECUTABLE_TASKS.filter(item => item.variant)) {
    bank.push(make('Coding & SQL', task.id, 0, task.difficulty, 'executable', task.prompt,
      { taskId:task.id, title:task.title, language:task.language }));
  }
  return bank;
}

export const QUESTION_BANK = buildQuestionBank();
export const BANK_CATEGORIES = [...new Set(QUESTION_BANK.map(item => item.category))];
export function selectQuestions({ category = '', difficulty = '', count = 10 } = {}, random = Math.random) {
  const pool = QUESTION_BANK.filter(item => item.type !== 'executable' &&
    (!category || item.category === category) && (!difficulty || item.difficulty === difficulty));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, Math.min(20, count)));
}
