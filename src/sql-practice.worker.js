import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { compareRows, EXECUTABLE_TASKS } from './lib/executable-practice.js';

let engine;
self.onmessage = async event => {
  try {
    const task = EXECUTABLE_TASKS.find(item => item.id === event.data.id && item.language === 'SQL');
    const query = String(event.data.code || '').trim();
    if (!task || query.length > 12000 || !/^(select|with)\b/i.test(query)) throw new Error('Enter one SELECT or WITH query.');
    engine ||= initSqlJs({ locateFile:() => wasmUrl });
    const SQL = await engine;
    const results = task.setups.map((setup, index) => {
      const db = new SQL.Database();
      try {
        db.run(setup); db.run('PRAGMA query_only = ON');
        let count = 0, rows = [], columns = [];
        for (const statement of db.iterateStatements(query)) {
          if (++count > 1) throw new Error('Run one query at a time.');
          columns = statement.getColumnNames();
          while (statement.step()) {
            if (rows.length >= 100) throw new Error('Result exceeds 100 rows.');
            rows.push(statement.get());
          }
        }
        if (!count) throw new Error('The query returned no statement.');
        return { passed:compareRows(rows, task.expected[index]), columns, rows };
      } finally { db.close(); }
    });
    self.postMessage({ results });
  } catch (error) { self.postMessage({ error:String(error.message || error).slice(0, 500) }); }
};
