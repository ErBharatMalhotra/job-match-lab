const position = item => ({ x: item.transform?.[4], y: item.transform?.[5], width: item.width || 0, text: item.str || '' });

// Detect two distinct columns only when several baselines contain text on both sides.
// Preserve the PDF's own reading order for ordinary single-column documents.
export function pdfPageText(items, pageWidth) {
  const words = items.filter(item => typeof item.str === 'string' && item.str.trim()).map(position)
    .filter(item => Number.isFinite(item.x) && Number.isFinite(item.y));
  const fallback = () => items.map(item => (item.str || '') + (item.hasEOL ? '\n' : ' ')).join('');
  if (!Number.isFinite(pageWidth) || words.length < 8) return fallback();
  const rows = [];
  for (const word of words.sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find(candidate => Math.abs(candidate.y - word.y) <= 2.5);
    if (row) row.words.push(word);
    else rows.push({ y: word.y, words: [word] });
  }
  let best = null;
  for (const fraction of [0.28, 0.32, 0.36, 0.4, 0.45]) {
    const boundary = pageWidth * fraction;
    let paired = 0, crossing = 0;
    for (const row of rows) {
      const left = row.words.some(w => w.x + w.width <= boundary - 6);
      const right = row.words.some(w => w.x >= boundary + 6);
      if (row.words.some(w => w.x < boundary + 6 && w.x + w.width > boundary - 6)) crossing++;
      if (left && right) paired++;
    }
    if (paired >= 3 && crossing <= Math.max(1, rows.length * 0.12) &&
        (!best || paired - crossing > best.score)) best = { boundary, score: paired - crossing };
  }
  if (!best) return fallback();
  const render = list => list.map(row => row.words.sort((a, b) => a.x - b.x).map(w => w.text).join(' ').trim())
    .filter(Boolean).join('\n');
  const left = [], right = [];
  for (const row of rows) {
    const l = row.words.filter(w => w.x < best.boundary);
    const r = row.words.filter(w => w.x >= best.boundary);
    if (l.length) left.push({ words: l });
    if (r.length) right.push({ words: r });
  }
  return [render(left), render(right)].filter(Boolean).join('\n');
}
