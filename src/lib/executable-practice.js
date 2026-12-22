import { practicalVariants } from './practical-variants.js';
export const EXECUTABLE_TASKS = [
  {
    id:'unique-ids', language:'JavaScript', title:'Preserve unique IDs',
    prompt:'Implement solution(ids), returning each ID once in first-seen order.',
    starter:'function solution(ids) {\n  // Return the unique IDs in their original order.\n  return [];\n}',
    cases:[
      { args:[[3,1,3,2]], expected:[3,1,2] },
      { args:[[]], expected:[] },
      { args:[['a','a','b','a']], expected:['a','b'] }
    ]
  },
  {
    id:'capacity', language:'JavaScript', title:'Calculate remaining capacity',
    prompt:'Implement solution(capacity, bookings). Return the remaining seats, or 0 when bookings exceed capacity.',
    starter:'function solution(capacity, bookings) {\n  return 0;\n}',
    cases:[
      { args:[20,[5,8]], expected:7 },
      { args:[10,[6,7]], expected:0 },
      { args:[0,[]], expected:0 }
    ]
  },
  {
    id:'incident-window', language:'JavaScript', title:'Find peak incident volume',
    prompt:'Implement solution(counts, width). Return the largest sum of any consecutive window of width values. Return 0 for invalid widths.',
    starter:'function solution(counts, width) {\n  return 0;\n}',
    cases:[
      { args:[[2,5,1,6],2], expected:7 },
      { args:[[3,3,3],3], expected:9 },
      { args:[[1],2], expected:0 }
    ]
  },
  {
    id:'ticket-counts', language:'SQL', title:'Count tickets by owner',
    prompt:'Return owner and ticket_count for each owner, ordered by owner ascending.',
    schema:'tickets(id INTEGER, owner TEXT)',
    setups:[
      "CREATE TABLE tickets(id INTEGER, owner TEXT); INSERT INTO tickets VALUES (1,'Ana'),(2,'Ben'),(3,'Ana');",
      "CREATE TABLE tickets(id INTEGER, owner TEXT); INSERT INTO tickets VALUES (1,'Zoe'),(2,'Lee'),(3,'Lee'),(4,'Lee');"
    ],
    expected:[[['Ana',2],['Ben',1]],[['Lee',3],['Zoe',1]]],
    starter:'SELECT owner\nFROM tickets\n-- Add counting, grouping and ordering\n;'
  },
  {
    id:'customer-orders', language:'SQL', title:'Include customers with no orders',
    prompt:'Return customer name and order_count for every customer, ordered by name ascending.',
    schema:'customers(id INTEGER, name TEXT) · orders(id INTEGER, customer_id INTEGER)',
    setups:[
      "CREATE TABLE customers(id INTEGER, name TEXT); CREATE TABLE orders(id INTEGER, customer_id INTEGER); INSERT INTO customers VALUES (1,'Ana'),(2,'Ben'); INSERT INTO orders VALUES (10,1),(11,1);",
      "CREATE TABLE customers(id INTEGER, name TEXT); CREATE TABLE orders(id INTEGER, customer_id INTEGER); INSERT INTO customers VALUES (1,'Lee'),(2,'Zoe'); INSERT INTO orders VALUES (10,2);"
    ],
    expected:[[['Ana',2],['Ben',0]],[['Lee',0],['Zoe',1]]],
    starter:'SELECT /* name and count */\nFROM customers\n-- Add the join and grouping\n;'
  },
  {
    id:'sales-total', language:'SQL', title:'Find qualifying sales',
    prompt:'Return region and total_sales for regions with total sales above 100, ordered by region ascending.',
    schema:'sales(region TEXT, amount INTEGER)',
    setups:[
      "CREATE TABLE sales(region TEXT, amount INTEGER); INSERT INTO sales VALUES ('East',60),('East',50),('West',90);",
      "CREATE TABLE sales(region TEXT, amount INTEGER); INSERT INTO sales VALUES ('North',100),('South',80),('South',40),('West',130);"
    ],
    expected:[[['East',110]],[['South',120],['West',130]]],
    starter:'SELECT region, SUM(amount) AS total_sales\nFROM sales\n-- Filter groups by their total\nORDER BY region;'
  },
  ...practicalVariants()
];

export function compareRows(actual, expected) {
  return JSON.stringify(actual) === JSON.stringify(expected);
}
