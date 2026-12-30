// Original exercises use fictional data. Listing titles provide context only.
const TASKS = {
  'Next.js': ['Build a fictional product page with a server-rendered product list and a client-side filter.', ['Separate server and client responsibilities', 'Describe loading and empty states', 'Explain how you would test the filter']],
  React: ['Design a small support queue with a filter and a selected-ticket detail view.', ['Describe state ownership', 'Handle an empty result', 'Explain one interaction test']],
  TypeScript: ['Model a fictional support ticket as a discriminated union and write a function that handles each status.', ['Define the variants', 'Handle every status', 'Describe a type-checking example']],
  JavaScript: ['Write a function that groups fictional orders by customer and handles an empty array.', ['Define input and output', 'Check repeated customers', 'Explain an edge case']],
  SQL: ['Using orders(customer_id, amount), write a query for total spending per customer.', ['Group by customer', 'Check totals using two sample orders', 'Explain how null amounts are handled']],
  Python: ['Write a Python approach to validate fictional invoice amounts and report invalid row numbers.', ['Handle invalid values', 'Keep zero amounts', 'Describe a test case']],
  Excel: ['Reconcile two fictional order sheets using order IDs and amounts.', ['Look up matching IDs', 'Flag missing IDs', 'Check amount differences']],
  AWS: ['Sketch a minimal AWS deployment for a fictional reporting service.', ['Identify service boundaries', 'Describe least-privilege access', 'Plan a failure check']],
  Docker: ['Draft a container setup for a fictional reporting API.', ['Describe the image build', 'Avoid embedding secrets', 'Explain a health check']],
  'Project management': ['Plan a fictional release with a delayed dependency.', ['Assign owners', 'Explain a trade-off', 'Set a check-in']],
  'Product management': ['Compare two feature requests for a fictional product.', ['Separate evidence and assumptions', 'Describe trade-offs', 'Propose a decision']],
  Negotiation: ['Draft a response to two fictional teams competing for the same deadline.', ['Name both needs', 'Propose a trade-off', 'Invite confirmation']]
};

export function dailyPractice(skill, job, fallback) {
  if (!skill || !job || !fallback) return null;
  const task = TASKS[skill];
  return {
    skill, jobId:job.id, title:job.title, company:job.company, url:job.url,
    prompt:task ? task[0] : fallback.prompt,
    checklist:task ? task[1] : [fallback.check, 'Explain one decision and one limitation.'],
    specific:!!task
  };
}

export function practiceResumeBullet(task, reflection) {
  const text = String(reflection || '').trim().replace(/\s+/g, ' ');
  if (!task || text.length < 20 || text.length > 240) return null;
  return `Self-directed practice · ${task.skill}: ${text}`;
}
