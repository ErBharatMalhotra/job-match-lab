// Apply private terms to every rendered field, including public milestone summaries.
export function redactPrivateTerms(value, terms = []) {
  let text = String(value ?? 'Unavailable');
  for (const term of [...terms].filter(t => typeof t === 'string' && t.trim())
    .map(t => t.trim()).sort((a, b) => b.length - a.length)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(escaped, 'gi'), '[private term redacted]');
  }
  return text;
}
