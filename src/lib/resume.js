// Only replace an opening verb. Do not add skills, numbers or accomplishments.
export function suggestWording(text) {
  const replacements = [
    [/^Built\b/i, 'Developed'],
    [/^Made\b/i, 'Created'],
    [/^Helped build\b/i, 'Contributed to building'],
    [/^Worked on\b/i, 'Contributed to']
  ];
  for (const [pattern, replacement] of replacements) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return text;
}
