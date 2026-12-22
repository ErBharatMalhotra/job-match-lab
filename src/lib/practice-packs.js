const q = (topic, prompt, options, correct, explanation) => ({ topic, prompt, options, correct, explanation });

export const PRACTICE_PACKS = [
  {
    id:'shl', title:'SHL-style numerical reasoning', focus:'Tables, percentages & workplace data',
    source:'https://service.shl.com/docs/Verify_Numerical_Ability_Fact_Sheet.pdf',
    sourceLabel:'SHL numerical ability overview',
    questions:[
      q('Percent change','Revenue rises from 240 to 300 units. What is the percentage increase?',
        ['20%','25%','30%','60%'],1,'The increase is 60. Divide by the original 240 to get 25%.'),
      q('Ratios','A team allocates 84 hours to support and development in a 2:5 ratio. How many hours go to support?',
        ['12','24','42','60'],1,'Seven equal parts represent 84 hours. Two parts are 24 hours.'),
      q('Weighted averages','A branch sells 20 items at 5 units each and 30 at 8 units each. What is the average price per item?',
        ['6.0','6.5','6.8','7.0'],2,'Total sales are 340 units across 50 items, giving 6.8 units per item.'),
      q('Probability','A box contains 3 red and 9 blue cards. One card is selected at random. What is the probability it is red?',
        ['1/3','1/4','1/9','3/4'],1,'Three of the twelve equally likely cards are red, so the probability is 1/4.'),
      q('Table interpretation','Monthly orders are 80, 100 and 120. Returns are 8, 15 and 12 respectively. Which month has the highest return rate?',
        ['Month 1','Month 2','Month 3','Months 1 and 3 tie for highest'],1,'The return rates are 10%, 15% and 10%. Month 2 has the highest rate.')
    ]
  },
  {
    id:'codility', title:'Codility-style reasoning', focus:'Programming tasks, complexity & edge cases',
    source:'https://www.codility.com/candidates/', sourceLabel:'Codility candidate preparation',
    questions:[
      q('Prefix sums','An array has a prefix sum P where P[0] = 0 and P[i+1] = P[i] + A[i]. How do you find the sum from index 2 through 5 inclusive?',
        ['P[5] - P[2]','P[6] - P[2]','P[6] - P[3]','P[5] + P[2]'],1,'P[6] includes index 5. Subtract P[2] to remove the first two elements.'),
      q('Complexity','A loop doubles its counter from 1 until it reaches n. What is its time complexity?',
        ['O(n)','O(n²)','O(log n)','O(1)'],2,'The counter doubles each iteration, so the iteration count grows logarithmically.'),
      q('Boundary tests','A function returns the second largest distinct number. Which input tests the case where no answer exists?',
        ['[1, 2, 3]','[2, 2, 2]','[1, 1, 3]','[-2, -1, 0]'],1,'An array containing one distinct value has no second largest distinct number.'),
      q('Invariants','An algorithm removes adjacent equal pairs repeatedly. Which property must hold when it terminates?',
        ['All remaining values are distinct','No adjacent values are equal','The result is sorted','The length is always zero'],1,'Termination means no adjacent equal pair remains. Nonadjacent duplicates can still exist.'),
      q('Testing','A function works on examples but fails on very large inputs. What should you examine first?',
        ['Only variable names','Time and memory growth with input size','Only the editor settings','Whether examples use spaces'],1,'Complexity and resource use often explain failures that appear only at large input sizes.')
    ]
  },
  {
    id:'amazon', title:'Amazon-inspired', focus:'Software & work scenarios',
    source:'https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics',
    sourceLabel:'Amazon software interview topics',
    questions:[
      q('Algorithms','A service checks whether each incoming order ID has appeared before. Which structure gives average constant-time membership checks?',
        ['A sorted array with linear search','A hash set','A linked list','A stack'],1,
        'A hash set supports average O(1) membership checks. A linear scan grows with the number of stored IDs.'),
      q('Customer impact','A checkout error affects a small group of customers. What is the most useful first response?',
        ['Wait until the error becomes widespread','Rewrite checkout immediately','Confirm impact and use the safest available mitigation','Close the incident because the rate is low'],2,
        'Measure the affected scope and mitigate safely. A broad rewrite introduces risk before the cause is understood.'),
      q('Metrics','A queue processes 120 orders in 3 minutes at a steady rate. How many orders would it process in 10 minutes?',
        ['360','400','420','1,200'],1,'The rate is 40 orders per minute. At the same rate, 10 minutes gives 400 orders.'),
      q('Ownership','A dependency may miss a launch deadline. What should the owner do?',
        ['Hide the risk until launch day','Promise the date without checking','Escalate with evidence, options and a decision deadline','Transfer responsibility without context'],2,
        'Early, specific communication gives stakeholders time to choose a mitigation.'),
      q('Databases','Two workers may reserve the last item at the same time. Which approach best prevents overselling?',
        ['Use an atomic conditional update within the database','Check a cached count before writing','Add a longer delay between requests','Retry every write without a condition'],0,
        'A conditional update can reserve only when stock remains positive, preventing both workers from taking the same item.')
    ]
  },
  {
    id:'google', title:'Google-inspired', focus:'Problem solving & algorithms',
    source:'https://services.google.com/fh/files/misc/preparing_for_google_technical_internship_interviews.pdf',
    sourceLabel:'Google technical interview preparation',
    questions:[
      q('Complexity','A function compares every pair of n items. What is its time complexity?',
        ['O(log n)','O(n)','O(n²)','O(1)'],2,'The number of pairs is n(n−1)/2, which grows quadratically.'),
      q('Clarification','A prompt asks for the “best” route through a graph. What should you clarify first?',
        ['Whether the result should minimize distance, time or cost','Which editor theme to use','Whether all node labels are uppercase','How to print the final answer'],0,
        'The objective determines the algorithm and what a correct route means.'),
      q('Binary search','A sorted list contains 1,024 values. Roughly how many halvings reduce the search space to one value?',
        ['5','10','32','512'],1,'Since 1,024 is 2 to the power of 10, ten halvings leave one value.'),
      q('Edge cases','A function returns the largest value in a list. Which test exposes an unspecified edge case?',
        ['A list of three positive values','A list with equal values','An empty list','A list in descending order'],2,
        'An empty list has no maximum. The contract should define whether to return a sentinel or report an error.'),
      q('Graphs','For the shortest path in an unweighted graph, which traversal is a natural choice?',
        ['Depth-first search without tracking distance','Breadth-first search','Sorting node names','A random walk'],1,
        'Breadth-first search visits nodes in layers of increasing edge count.')
    ]
  },
  {
    id:'microsoft', title:'Microsoft-inspired', focus:'Engineering design & testing',
    source:'https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html',
    sourceLabel:'Microsoft technical interview guidance',
    questions:[
      q('Testing','A date parser accepts ISO dates. Which test is most valuable for a leap-year boundary?',
        ['2024-02-29 and 2023-02-29','Only 2024-01-01','Only a date in December','A blank screen screenshot'],0,
        'A valid and an invalid February 29 distinguish leap-year handling from simple format validation.'),
      q('System design','A notification service must retry failed deliveries. What prevents duplicate notifications?',
        ['A longer timeout alone','An idempotency key per delivery','Sending every retry to a new recipient','Disabling all retries'],1,
        'A stable idempotency key lets the receiver recognize repeated delivery attempts.'),
      q('Customer needs','Two users request conflicting changes. What is the best first design step?',
        ['Implement the loudest request','Ignore both requests','Clarify the underlying tasks and constraints','Choose the more complex option'],2,
        'Understanding the tasks makes it possible to evaluate alternatives against actual needs.'),
      q('Debugging','A service slows down after a release. What evidence best helps locate the regression?',
        ['A guess based on the largest file','Latency traces compared with the previous release','The number of open browser tabs','A new logo for the service'],1,
        'Comparable traces show where time increased and help isolate the affected component.'),
      q('Security','An API returns a user document by ID. What should it check on every request?',
        ['Only that the ID is numeric','Only that the UI hid other IDs','That the authenticated user may access that document','That the document title is short'],2,
        'Authorization must be enforced on the server for the specific document.')
    ]
  },
  {
    id:'meta', title:'Meta-inspired', focus:'Coding reasoning & product architecture',
    source:'https://d3no4ktch0fdq4.cloudfront.net/public/course/files/Meta_SWE_full_loop_guide.pdf',
    sourceLabel:'Meta engineering interview guide',
    questions:[
      q('Verification','A feed deduplicator keeps the newest item for each author. Which case best tests equal timestamps?',
        ['No items at all','Two items by one author with the same timestamp','One item per author','A list with a single author name'],1,
        'A tie forces the implementation to define a deterministic rule for equal timestamps.'),
      q('Data structures','A feed needs to retrieve the most recent of several sorted streams. What structure fits?',
        ['A min-heap or max-heap keyed by the next timestamp','A plain stack of all items','A set of author names only','A bitmap of account IDs'],0,
        'A heap tracks the next candidate from each stream and supports efficient merging.'),
      q('Architecture','A new feed ranking rule improves clicks but raises latency. What should you compare?',
        ['Only total clicks','Only server count','User impact and latency against agreed guardrails','The number of code comments'],2,
        'Evaluate the benefit alongside latency and other guardrails before a wider rollout.'),
      q('Communication','A coding prompt omits the input size. What is a useful next step?',
        ['Assume the smallest possible input','Ask about input bounds and explain the trade-off','Skip complexity analysis','Write code before reading the prompt'],1,
        'Input bounds inform whether a simple approach is adequate or a faster one is needed.'),
      q('Testing','A function reverses a list in place. Which property should hold after applying it twice?',
        ['The list is sorted','The length doubles','The original list order is restored','Every element becomes zero'],2,
        'Reversal is its own inverse, so applying it twice restores the original order.')
    ]
  },
  {
    id:'analytics', title:'Data & analytics', focus:'SQL, metrics & experiments',
    source:'', sourceLabel:'',
    questions:[
      q('SQL','A table has 100 rows and 20 rows have a NULL value in revenue. What does COUNT(revenue) return?',
        ['100','80','20','0'],1,'COUNT(column) counts non-NULL values, so 80 rows contribute.'),
      q('Experiments','An experiment assigns users by random ID. Why randomize?',
        ['To guarantee every outcome improves','To reduce systematic differences between groups','To avoid recording outcomes','To make the sample smaller'],1,
        'Random assignment helps balance confounding factors between groups.'),
      q('Statistics','A dataset has one extremely large value. Which measure is usually less affected?',
        ['Mean','Sum','Median','Maximum'],2,'The median depends on the middle position and is less sensitive to extreme values.'),
      q('Data quality','A dashboard shows a sudden drop in signups. What should you check first?',
        ['Whether tracking or ingestion changed','Whether to remove all historical data','Whether the chart needs a new color','Whether to rename the metric'],0,
        'A tracking failure can mimic a real drop. Verify the data pipeline before interpreting the result.'),
      q('SQL','A LEFT JOIN keeps every customer and matches orders when present. What happens to a customer with no order?',
        ['The customer is omitted','The customer appears with NULL order fields','The customer appears twice','The query must fail'],1,
        'A left join retains unmatched left rows and fills right-side columns with NULL.')
    ]
  },
  {
    id:'business', title:'Business & marketing', focus:'Campaigns, decisions & communication',
    source:'', sourceLabel:'',
    questions:[
      q('Campaigns','A campaign spends 600 units and generates 30 qualified leads. What is cost per qualified lead?',
        ['15','20','30','60'],1,'Divide spend by qualified leads: 600 / 30 = 20.'),
      q('Prioritization','A launch email has conflicting product claims. What should happen before sending?',
        ['Send immediately to everyone','Verify claims with the product owner','Remove the unsubscribe link','Double the audience size'],1,
        'Verifying claims reduces the risk of misleading recipients.'),
      q('Measurement','Traffic rises while conversions stay constant. What happens to conversion rate?',
        ['It rises','It falls','It stays constant','It becomes impossible to calculate'],1,
        'With the same number of conversions and a larger denominator, the rate falls.'),
      q('Research','Five customer interviews reveal different pain points. What is the most defensible next step?',
        ['Treat the most recent interview as universal','Group themes and validate them with more evidence','Claim every customer agrees','Ignore the interviews'],1,
        'Qualitative themes can guide further validation without implying a representative sample.'),
      q('Communication','A stakeholder asks for a report by tomorrow with incomplete data. What should you share?',
        ['A confident estimate with no caveats','A scoped report showing gaps and next steps','A blank report','A fabricated final figure'],1,
        'A scoped report gives the stakeholder useful information and makes uncertainty visible.')
    ]
  },
  {
    id:'operations', title:'Operations & support', focus:'Service, prioritization & process',
    source:'https://cdn.cms.amazon.jobs/8f/38/ad63f702450c9c6d93ab31b63a36/fma-candidate-prep-materials-external.pdf',
    sourceLabel:'Amazon field manager preparation guide',
    questions:[
      q('Prioritization','Three tickets arrive together. One blocks all customers from signing in. What should be prioritized?',
        ['The outage affecting sign-in','The shortest cosmetic request','The newest ticket regardless of impact','The ticket with the longest title'],0,
        'Severity and customer impact make the sign-in outage the immediate priority.'),
      q('Capacity','A team completes 48 requests in 4 hours at a steady rate. How many per hour is that?',
        ['8','12','16','24'],1,'48 divided by 4 gives 12 requests per hour.'),
      q('Handoffs','A support case changes owners. What makes the handoff most useful?',
        ['Only the customer name','A summary of symptoms, actions and next steps','A promise the issue is resolved','Deleting the prior notes'],1,
        'A concise handoff prevents repeated work and preserves context.'),
      q('Quality','A recurring error appears after a process change. What helps identify the cause?',
        ['Measure error patterns before and after the change','Blame the newest team member','Hide error reports','Change several unrelated steps at once'],0,
        'Comparing patterns and isolating changes gives a stronger basis for a fix.'),
      q('Planning','A supplier delay threatens tomorrow’s shipment. What should the coordinator do?',
        ['Wait until the shipment is late','Check alternatives and communicate the risk early','Promise delivery without checking','Cancel all orders'],1,
        'Early communication and verified alternatives help protect the delivery commitment.')
    ]
  }
];

export function getPracticePack(id) {
  return PRACTICE_PACKS.find(pack => pack.id === id) || null;
}
