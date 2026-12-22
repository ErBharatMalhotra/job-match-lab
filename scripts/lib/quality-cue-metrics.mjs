export function summarizeCueResults(results) {
  const confusion = {};
  for (const r of results) {
    confusion[r.expected] ||= {};
    confusion[r.expected][r.actual] = (confusion[r.expected][r.actual] || 0) + 1;
  }
  const perClass = Object.fromEntries(['required','preferred','mentioned','missing'].map(label => {
    const support = results.filter(r => r.expected === label).length;
    const predicted = results.filter(r => r.actual === label).length;
    const truePositive = results.filter(r => r.expected === label && r.actual === label).length;
    return [label,{support,predicted,truePositive,precision:predicted ? truePositive/predicted : null,
      recall:support ? truePositive/support : null}];
  }));
  return { correct:results.filter(r => r.expected === r.actual).length,total:results.length,confusion,perClass };
}
