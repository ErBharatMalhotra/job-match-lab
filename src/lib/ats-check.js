import { classifySkillEvidence, extractSkills } from './matching.js';
import { suggestWording } from './resume.js';

// Bare canonical names are accepted in a skills list. In prose the feed
// extractor remains conservative about words such as Go and Spring.
function resumeMentions(text) {
  const skills = new Set(extractSkills(text));
  for (const item of text.split(/[,|·]/)) {
    const value = item.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim();
    if (value === 'Go' || value === 'Spring') skills.add(value);
  }
  for (const skill of ['Go', 'Spring']) {
    if (new RegExp('\\b' + skill + '\\s+(?:experience|knowledge|proficiency|skills?)\\b').test(text)) skills.add(skill);
  }
  return [...skills];
}

// Explicit learning goals and denials are useful context, but they should not
// increase a resume's coverage. This is a conservative English-language cue
// check, not a verification of experience.
export function resumeSkillSignals(text) {
  const positive = new Map(), qualified = new Set();
  const qualifier = /\b(?:no\s+(?:(?:prior|professional|practical|hands.on)\s+)?(?:experience|knowledge|skills?|proficiency|familiarity)(?:\s+(?:in|with|of))?|no|(?:not|never)\s+(?:(?:yet|currently|previously)\s+)?(?:experienced|proficient|familiar|worked|used|learned|know)(?:\s+(?:in|with|in using))?|(?:currently\s+)?(?:\b(?<!machine )(?<!deep )(?<!reinforcement )learning|studying|aspiring to learn|want to learn|interested in learning)(?:\s+(?:how to use|to use))?|without(?:\s+(?:experience|knowledge)(?:\s+(?:in|with|of))?)?)\s+/gi;
  for (const line of String(text).slice(0, 100000).split(/\r?\n/)) {
    for (const clause of line.split(/;|\b(?:but|however|although)\b|\band\s+(?=(?:(?:have|has|had)\s+(?!no\b|not\b)|experienced\s+in|built|developed|created|used|use|implemented|maintained|designed|worked)\b)|,\s*(?=[\w+#. /-]{1,30}\s+(?:is|are)\s+(?:my|our)\b)|(?<=[.!?])\s+(?=[A-Z])/i)) {
      const skills = resumeMentions(clause);
      if (!skills.length) continue;
      const excluded = new Set();
      for (const match of clause.matchAll(qualifier)) {
        const tail = clause.slice(match.index + match[0].length);
        // Only apply the qualifier when a skill follows it directly or after
        // a short connector. Avoid treating "learning platform using SQL" as
        // a claim of learning SQL.
        const list = tail.replace(/^(?:the|programming in)\s+/i, '').split(/\b(?:for|using|while|because|on|at)\b/i)[0];
        const opening = list.trim().split(/\s+/).slice(0, 2).join(' ');
        if (resumeMentions(opening).length) {
          for (const skill of resumeMentions(list)) excluded.add(skill);
        }
      }
      // "No Python experience or SQL knowledge" qualifies the whole list.
      if (/^\s*(?:[-*•]\s*)?(?:I (?:have |had )?)?no\s+/i.test(clause) &&
          /\b(?:experience|knowledge|proficiency)\b/i.test(clause)) {
        for (const skill of skills) excluded.add(skill);
      }
      // Common resume notation such as "Python: no experience".
      for (const part of clause.split(',')) {
        for (const match of part.matchAll(/\bno\s+([^:;,.!?]{1,35}?)\s+(?:experience|knowledge|proficiency)\b/gi)) {
          for (const skill of resumeMentions(match[1])) excluded.add(skill);
        }
        const reverse = part.match(/^\s*(.+?)\s+(?:experience|knowledge|proficiency)\s*:\s*(?:none|no|zero)\b/i);
        if (reverse) for (const skill of resumeMentions(reverse[1])) excluded.add(skill);
        if (/\b(?:no (?:prior |professional )?(?:experience|knowledge)|currently learning|not (?:experienced|proficient|familiar))\b/i.test(part) &&
            /[:(]\s*(?:no|currently|not)\b/i.test(part)) {
          for (const skill of resumeMentions(part.split(/[:(]/)[0])) excluded.add(skill);
        }
      }
      for (const skill of skills) {
        if (excluded.has(skill)) qualified.add(skill);
        else if (!positive.has(skill)) positive.set(skill, clause.trim().slice(0, 220));
      }
    }
  }
  return { positive, qualified };
}

// A transparent local estimate of explicit skill coverage. This is not an
// employer's ATS score and does not infer experience from keyword presence.
export function analyzeAts({ resume = '', description = '', job = null, confirmed = [] } = {}) {
  const text = String(resume).slice(0, 100000);
  const evidence = job
    ? Object.fromEntries((job.skills || []).map(skill => [skill, job.skillEvidence?.[skill] || 'mentioned']))
    : classifySkillEvidence(String(description).slice(0, 30000));
  const { positive:excerpts, qualified } = resumeSkillSignals(text);
  const confirmedSet = new Set(confirmed);
  const weight = { required:3, preferred:2, mentioned:1, optional:0 };
  const rows = Object.entries(evidence).map(([skill, kind]) => ({
    skill, kind:kind in weight ? kind : 'mentioned', present:excerpts.has(skill), confirmed:confirmedSet.has(skill),
    qualifiedOnly:qualified.has(skill) && !excerpts.has(skill),
    excerpt:excerpts.get(skill) || ''
  })).sort((a, b) => (weight[b.kind] - weight[a.kind]) || a.skill.localeCompare(b.skill));
  const total = rows.reduce((n, row) => n + weight[row.kind], 0);
  const matched = rows.reduce((n, row) => n + (row.present ? weight[row.kind] : 0), 0);
  const checks = [
    { label:'Selectable text', pass:!!text.trim() },
    { label:'Experience section', pass:/^\s*(?:professional |work |employment |career )?(?:experience|employment history|work history)\s*:?[ \t]*$/im.test(text) },
    { label:'Skills section', pass:/^\s*(?:(?:technical|core|key|professional) )?(?:skills|competencies|technologies|expertise)\s*:?[ \t]*$/im.test(text) },
    { label:'Contact email', pass:/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(text) }
  ];
  const edits = text.split('\n').map((line, index) => {
    const prefix = line.match(/^\s*(?:[-*•]\s+)?/)?.[0] || '';
    return { line, index, suggestion:prefix + suggestWording(line.slice(prefix.length)) };
  }).filter(item => item.suggestion !== item.line && item.line.trim().length > 8);
  return { rows, score:total ? Math.round(100 * matched / total) : null, checks, edits,
    matched:rows.filter(row => row.present && weight[row.kind] > 0).length,
    eligible:rows.filter(row => weight[row.kind] > 0).length };
}

export function appendConfirmedSkill(text, skill, confirmed) {
  if (!confirmed.includes(skill) || resumeSkillSignals(text).positive.has(skill)) return text;
  const lines = text.trimEnd().split('\n');
  const heading = lines.findIndex(line => /^\s*(?:(?:technical|core|key|professional) )?skills\s*:?[ \t]*$/i.test(line));
  if (heading >= 0) { lines.splice(heading + 1, 0, skill); return lines.join('\n'); }
  return text.trimEnd() + '\n\nSkills\n' + skill;
}

export function applyLineSuggestion(text, edit) {
  const lines = text.split('\n');
  if (!edit || lines[edit.index] !== edit.line) return text;
  lines[edit.index] = edit.suggestion;
  return lines.join('\n');
}
