import { extractSkills, safeUrl } from './matching.js';

export const LETTER_TYPES = ['Cover letter', 'Follow-up', 'Thank you'];

export function draftLetter(type, job, profile) {
  const name = profile.isSample ? '[Your name]' : (profile.name || '[Your name]');
  const role = job?.title || '[Role]';
  const company = job?.company || '[Company]';
  const bullets = (profile.bullets || []).filter(b => typeof b === 'string' && b.trim());
  const relevance = text => extractSkills(text).filter(skill => job?.skills?.includes(skill)).length;
  const evidence = profile.isSample ? '' : [...bullets].sort((a, b) => relevance(b) - relevance(a))[0]?.trim();
  if (type === 'Follow-up') return `Hello [Contact name],\n\nI’m following up on my application for ${role} at ${company}. I remain interested in the opportunity and would appreciate any updates on the next steps.\n\nThank you,\n${name}`;
  if (type === 'Thank you') return `Hello [Contact name],\n\nThank you for speaking with me about the ${role} position at ${company}. I appreciated learning about [specific topic discussed]. I would be glad to provide any additional information.\n\nBest,\n${name}`;
  return `Dear Hiring Team,\n\nI’m writing to express my interest in the ${role} position at ${company}.\n\n${evidence ? 'One example of my experience is the following. ' + evidence : '[Add a relevant example from your confirmed experience.]'}\n\n[Explain why this role interests you and how your experience relates to it.]\n\nThank you for your consideration.\n\nBest,\n${name}`;
}

export function interviewQuestions(job) {
  const skills = [...new Set(Array.isArray(job?.skills) ? job.skills : [])].slice(0, 4);
  return [
    'Tell me about a project most relevant to this role. What was your contribution and outcome?',
    'Describe a difficult decision or trade-off you made. What alternatives did you consider?',
    ...skills.map(skill => `How have you used ${skill} in practice? What would you improve next time?`),
    'What would you like to learn about the team and the role?'
  ];
}

export function calendarEvent(job, localDateTime, minutes = 60) {
  const start = new Date(localDateTime);
  if (!localDateTime || !Number.isFinite(start.getTime()) || !Number.isFinite(minutes) || minutes < 5 || minutes > 480) return null;
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escape = value => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const end = new Date(start.getTime() + minutes * 60000);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Job Match Lab//Interview//EN',
    'BEGIN:VEVENT', `UID:${encodeURIComponent(job.id)}-${start.getTime()}@jobmatchlab.local`,
    'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(start), 'DTEND:' + stamp(end),
    'SUMMARY:' + escape('Interview: ' + job.title + ' at ' + job.company),
    'DESCRIPTION:' + escape('Job source: ' + (safeUrl(job.url) || '')),
    'END:VEVENT', 'END:VCALENDAR'];
  const encoder = new TextEncoder();
  const fold = line => {
    let result = '', size = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (size + bytes > 75) { result += '\r\n '; size = 1; }
      result += char;
      size += bytes;
    }
    return result;
  };
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function emptyKit() {
  return { letters: {}, notes: {}, completed: {}, date: '', minutes: 60 };
}
