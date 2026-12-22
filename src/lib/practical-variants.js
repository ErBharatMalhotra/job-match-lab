// Parameterized practice variants. Each family shares a technique; parameters
// and test data change. All fixtures are synthetic.
const domains = ['support tickets','orders','events','invoices','requests','bookings','deliveries','sessions','reports','messages'];
const js = (id, title, prompt, starter, cases, difficulty) => ({
  id, language:'JavaScript', title, prompt, starter, cases, difficulty, variant:true
});
const sql = (id, title, prompt, schema, setups, expected, starter, difficulty) => ({
  id, language:'SQL', title, prompt, schema, setups, expected, starter, difficulty, variant:true
});
export function practicalVariants() {
  const tasks = [];
  domains.forEach((domain, i) => {
    const n = i + 2, level = 'Foundation';
    tasks.push(js('js-dedupe-' + i, 'Deduplicate ' + domain,
      'Implement solution(ids). Return IDs in first-seen order, keeping only the first occurrence. IDs are strings.',
      'function solution(ids) {\n  return [];\n}', [
        { args:[['a','b','a','c','b']], expected:['a','b','c'] },
        { args:[Array.from({ length:n * 2 }, (_, j) => String(j % n))], expected:Array.from({ length:n }, (_, j) => String(j)) },
        { args:[[]], expected:[] }
      ], 'Intermediate'));
    tasks.push(js('js-capacity-' + i, 'Remaining capacity for ' + domain,
      'Implement solution(capacity, bookings). Return remaining capacity, clamped to zero. Bookings are nonnegative integers.',
      'function solution(capacity, bookings) {\n  return 0;\n}', [
        { args:[n * 5,[n,n * 2]], expected:n * 2 },
        { args:[n,[n,n]], expected:0 }, { args:[n,[]], expected:n }
      ], 'Intermediate'));
    tasks.push(js('js-window-' + i, 'Peak volume for ' + domain,
      'Implement solution(counts, width). Return the maximum sum of a consecutive window of width values. Return 0 for invalid widths.',
      'function solution(counts, width) {\n  return 0;\n}', [
        { args:[[n,2*n,1,3*n],2], expected:3*n + 1 },
        { args:[[n,n,n],3], expected:3*n }, { args:[[n],2], expected:0 }
      ], level));
    tasks.push(js('js-threshold-' + i, 'Filter ' + domain + ' by threshold',
      'Implement solution(values). Return values greater than or equal to ' + n * 10 + ', in original order.',
      'function solution(values) {\n  return [];\n}', [
        { args:[[n*10-1,n*10,n*10+2]], expected:[n*10,n*10+2] },
        { args:[[]], expected:[] }, { args:[[0,n*10+1]], expected:[n*10+1] }
      ], level));
    tasks.push(js('js-runs-' + i, 'Longest run in ' + domain,
      'Implement solution(values). Return the length of the longest consecutive run of equal values. Return 0 for an empty list.',
      'function solution(values) {\n  return 0;\n}', [
        { args:[[...Array(n).fill('a'),'b','b']], expected:Math.max(n,2) },
        { args:[['a','b','a']], expected:1 }, { args:[[]], expected:0 }
      ], level));

    const threshold = n * 10;
    const records = [[1,'East',threshold],[2,'West',threshold+5],[3,'East',threshold+2]];
    const setup = 'CREATE TABLE records(id INTEGER, region TEXT, amount INTEGER); INSERT INTO records VALUES ' +
      records.map(([id, region, amount]) => '(' + id + ",'" + region + "'," + amount + ')').join(',') + ';';
    const alternate = "CREATE TABLE records(id INTEGER, region TEXT, amount INTEGER); INSERT INTO records VALUES " +
      "(1,'East'," + (threshold+1) + "),(2,'East'," + threshold + "),(3,'North',2),(4,'West',3);";
    const schema = 'records(id INTEGER, region TEXT, amount INTEGER)';
    tasks.push(sql('sql-filter-' + i, 'Filter ' + domain + ' by amount',
      'Return id and amount for records with amount at least ' + threshold + ', ordered by id.',
      schema, [setup, alternate], [[[1,threshold],[2,threshold+5],[3,threshold+2]], [[1,threshold+1],[2,threshold]]],
      'SELECT id, amount FROM records\n-- Filter and order\n;', level));
    tasks.push(sql('sql-sum-' + i, 'Total ' + domain + ' by region',
      'Return region and total amount for every region, ordered by region.',
      schema, [setup, alternate], [[['East',2*threshold+2],['West',threshold+5]], [['East',2*threshold+1],['North',2],['West',3]]],
      'SELECT region, SUM(amount) FROM records\n-- Group and order\n;', level));
    tasks.push(sql('sql-having-' + i, 'Regions above target for ' + domain,
      'Return region and total amount where total exceeds ' + (threshold + 5) + ', ordered by region.',
      schema, [setup, alternate], [[['East',2*threshold+2]], [['East',2*threshold+1]]],
      'SELECT region, SUM(amount) FROM records\n-- Group and filter totals\n;', level));
    const joined = setup + " CREATE TABLE regions(name TEXT); INSERT INTO regions VALUES ('East'),('North'),('West');";
    tasks.push(sql('sql-join-' + i, 'Count ' + domain + ' including empty regions',
      'Return each region name and its record count, including regions with zero records. Order by name.',
      schema + ' · regions(name TEXT)', [joined, alternate + " CREATE TABLE regions(name TEXT); INSERT INTO regions VALUES ('East'),('North'),('West');"],
      [[['East',2],['North',0],['West',1]], [['East',2],['North',1],['West',1]]],
      'SELECT name FROM regions\n-- Join records and count\n;', level));
    tasks.push(sql('sql-distinct-' + i, 'Count distinct ' + domain + ' regions',
      'Return the number of distinct regions represented in records as one row.',
      schema, [setup, alternate], [[[2]],[[3]]], 'SELECT COUNT(*) FROM records;', level));
  });
  return tasks;
}
