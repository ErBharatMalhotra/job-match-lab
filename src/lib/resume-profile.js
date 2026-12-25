import { extractSkills, SKILLS } from './matching.js';
import { COUNTRIES } from './scenarios.js';

const headings = {
  experience: /^(?:(?:professional|work|employment|relevant|career)\s+)?(?:experience|employment history|work history|career history)$/i,
  education: /^(?:education|academic background|education and training)$/i,
  skills: /^(?:(?:top|technical|core|professional|key|relevant)\s+)?(?:skills|competencies|technologies|expertise)$/i,
  other: /^(?:summary|about(?: me)?|profile|certifications?|licenses?(?: and certifications?)?|projects?|languages|publications|recommendations|honors(?: and awards)?|awards|courses|interests|contact(?: information)?|volunteering|volunteer experience)$/i
};
const stripBullet = line => line.replace(/^\s*(?:[•●▪◦‣*–—-]|\d+[.)])\s+/, '').trim();
const bulletLine = line => /^\s*(?:[•●▪◦‣*–—-]|\d+[.)])\s+/.test(line);
const heading = line => {
  const normalized = stripBullet(line).replace(/[:：]\s*$/, '').trim();
  if (normalized.length > 55) return null;
  return Object.entries(headings).find(([, pattern]) => pattern.test(normalized))?.[0] || null;
};
const contactLine = line => /(?:https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\blinkedin\.com\/|\bgithub\.com\/|(?:\+\d[\d ()-]{7,}))/i.test(line);
const dateLine = line => /^(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:19|20)\d{2}(?:\s*[-–—]\s*(?:(?:\w+\s+)?(?:19|20)\d{2}|present|current))?$/i.test(line);
const plausibleName = line => {
  if (!line || /\b(?:resume|curriculum vitae|profile|summary|skills|contact|management|certifications)\b/i.test(line) || line.length > 65 || contactLine(line) || heading(line) || /[\d:|/@,]/.test(line)) return false;
  const words = line.split(/\s+/);
  return words.length >= 2 && words.length <= 5 && words.every(word => /^[\p{L}][\p{L}'’.-]*$/u.test(word));
};
const actionLine = line => /^(?:built|developed|created|led|managed|designed|implemented|delivered|improved|maintained|automated|analysed|analyzed|supported|coordinated|worked|helped|responsible|oversaw|launched|reduced|increased|wrote|trained|taught|researched|conducted|produced|resolved|optimized|optimised|owned|contributed|collaborated|implemented|engineered|tested|implemented)\b/i.test(line);
const negative = /\b(?:no|not|without|learning|aspiring|interested in|lack(?:ing)?)\b/i;

export function parseResumeProfile(text = '') {
  const lines = String(text).slice(0, 100000).replace(/\r/g, '').split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 1500);
  // LinkedIn exports often put Contact and Top Skills before the name.
  const roleWords = /\b(?:engineer|developer|manager|director|analyst|designer|consultant|specialist|lead|student|scientist|architect|officer|founder|intern|professor|teacher|researcher|administrator|president|head|recruiter)\b/i;
  const preludeEnd = lines.findIndex(line => ['experience', 'education'].includes(heading(line)));
  const prelude = lines.slice(0, preludeEnd < 0 ? Math.min(lines.length, 35) : Math.min(preludeEnd, 35));
  const candidates = prelude.map((line, index) => ({ line, index })).filter(({ line }) =>
    plausibleName(line) && !roleWords.test(line) && !extractSkills(line).length &&
    !/^(?:united states|united kingdom|south africa|new delhi|san francisco)$/i.test(line));
  const named = candidates.find(({ index }) => roleWords.test(prelude[index + 1] || '')) || candidates[0];
  const name = named?.line.slice(0, 80) || '';
  const sections = { header: [], experience: [], education: [], skills: [], other: [] };
  let section = 'header';
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index], kind = heading(line);
    if (kind) { section = kind; continue; }
    if (named && index === named.index) { section = 'header'; continue; }
    sections[section].push(line);
  }
  const next = named ? lines.slice(named.index + 1, named.index + 4) : sections.header.slice(0, 4);
  const headline = (named && next.find(line => !contactLine(line) && !dateLine(line) && !heading(line) &&
    line.length >= 4 && line.length <= 120 && !/\b(?:united states|united kingdom|india|canada|germany|australia|france|brazil|japan)\b/i.test(line))) || '';
  const country = named ? COUNTRIES.find(value => lines.slice(named.index + 1, named.index + 5)
    .some(line => line.toLowerCase() === value.toLowerCase() || line.toLowerCase().endsWith(', ' + value.toLowerCase()))) || '' : '';
  const email = String(text).match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] || '';
  const portfolio = String(text).match(/https?:\/\/(?:www\.)?(?:linkedin\.com\/in\/|github\.com\/)[^\s|,;]+/i)?.[0]?.replace(/[.)]+$/, '') || '';
  const contact = [email, portfolio].filter(Boolean).join(' · ').slice(0, 200);
  const education = sections.education.filter(line => !contactLine(line) && !/^page\s+\d/i.test(line))
    .map(stripBullet).join(' · ').slice(0, 500);
  const experience = sections.experience.length ? sections.experience : lines.filter(line => actionLine(stripBullet(line)));
  const bullets = [...new Set(experience.filter(line => !contactLine(line) && !dateLine(line) &&
    (bulletLine(line) || actionLine(stripBullet(line)) ||
      (sections.experience.length && line.length >= 45 && /[.!?]$/.test(line)))).map(stripBullet)
    .filter(line => line.length >= 12 && !heading(line)))].slice(0, 40).map(line => line.slice(0, 500));
  const skillText = [...sections.skills, ...experience].filter(line => !negative.test(line)).join('\n');
  const skills = extractSkills(skillText).filter(skill => SKILLS.includes(skill));
  return { name, headline, contact, education, country, bullets, skills };
}

// Example claims must never become confirmed through an ordinary profile save.
export function profileEditDraft(profile) {
  if (!profile.isSample) return { ...profile, skills: [...(profile.skills || [])], bullets: [...(profile.bullets || [])] };
  return { name: '', country: '', skills: [], bullets: [], isSample: true };
}

export function finalizeProfileEdit(draft) {
  const retained = new Set((draft.skills || []).map(skill => skill.trim().toLowerCase()));
  const next = { ...draft, isSample: false, name: draft.name.trim() || 'Your workspace' };
  if (draft.isSample) delete next.skillProofs;
  else if (draft.skillProofs) next.skillProofs = Object.fromEntries(Object.entries(draft.skillProofs)
    .filter(([skill]) => retained.has(skill.trim().toLowerCase())));
  return next;
}

export function mergeImportedProfile(current, parsed) {
  const base = current.isSample ? {
    ...current, name: 'Your workspace', headline: '', contact: '', education: '', bullets: [], skills: []
  } : { ...current };
  for (const key of ['name', 'headline', 'contact', 'education', 'country']) {
    if (parsed[key]) base[key] = parsed[key];
  }
  const combine = (existing, incoming) => {
    const seen = new Set();
    return [...(existing || []), ...incoming].filter(value => {
      const key = value.trim().replace(/\s+/g, ' ').toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  if (parsed.listMode === 'merge' && !current.isSample) {
    base.bullets = combine(base.bullets, parsed.bullets);
    base.skills = combine(base.skills, parsed.skills);
  } else {
    if (parsed.replaceBullets || parsed.bullets.length) base.bullets = [...parsed.bullets];
    if (parsed.replaceSkills || parsed.skills.length) base.skills = [...parsed.skills];
  }
  // A removed skill must not silently regain old evidence if it is added later.
  if (current.isSample) {
    delete base.skillProofs;
  } else if (base.skillProofs) {
    const retained = new Set((base.skills || []).map(skill => skill.trim().toLowerCase()));
    base.skillProofs = Object.fromEntries(Object.entries(base.skillProofs)
      .filter(([skill]) => retained.has(skill.trim().toLowerCase())));
  }
  return { ...base, isSample: false };
}
