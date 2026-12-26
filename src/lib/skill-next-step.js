import { locationStatus, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';
import { GUIDED_PRACTICE } from './guided-practice.js';

const EXERCISES = {
  SQL: { prompt:'Given orders(customer_id, amount), write a query for total spending per customer. Check it with two orders from the same customer.',
    check:'Verify the grouping and totals by hand.' },
  Negotiation: { prompt:'Two teammates need the same deadline. Write a short message that identifies both needs and proposes a trade-off.',
    check:'Check that both people could accept or revise the proposal.' },
  'Project management': { prompt:'A release has three tasks and one dependency is late. Draft a short plan with owners, risks and a next check-in.',
    check:'Check the dependency and ask the owner to confirm the plan.' },
  'Product management': { prompt:'Two customers request different features. Write the problem, evidence and trade-off for each before choosing one.',
    check:'Separate customer evidence from your assumptions.' }
};

// A practice suggestion is editorial guidance, never a skill certification.
export function skillNextStep(jobs, profile, skill, now = Date.now()) {
  if (!skill) return null;
  const seen = new Set();
  const matches = jobs.filter(job => {
    if (!job.id || seen.has(job.id)) return false;
    seen.add(job.id);
    return postingFreshness(job, now) === 'recent' &&
      locationStatus(job.location, profile.country) === 'supported' &&
      simulationSkills(job).includes(skill);
  });
  if (!matches.length) return null;
  const guided = GUIDED_PRACTICE.find(task => task.skill === skill);
  const exercise = EXERCISES[skill] || (guided && {
    prompt:guided.prompt, check:guided.checklist.join('. ') + '.', guidedId:guided.id
  }) || {
    prompt:'Choose a small task that uses ' + skill + '. Complete it with sample data or a fictional scenario.',
    check:'Compare the result with the original task requirements and explain one decision you made.'
  };
  return { skill, matches, exercise };
}
