import { classifyField } from './fields.js';

export const SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js',
  'Python', 'Java', 'Go', 'Rust', 'C++', 'C#', 'SQL', 'PostgreSQL', 'MongoDB',
  'Redis', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'Git',
  'HTML', 'CSS', 'GraphQL', 'REST', 'Django', 'FastAPI', 'Spring', 'Linux',
  'CI/CD', 'Figma', 'Selenium', 'Playwright', 'PyTorch', 'TensorFlow', 'Pandas',
  'Excel', 'Salesforce', 'CRM', 'Accounting', 'Bookkeeping', 'Financial reporting',
  'Financial analysis', 'Payroll', 'Sales', 'Lead generation', 'Negotiation',
  'Digital marketing', 'SEO', 'Copywriting', 'Content writing', 'Social media',
  'Google Analytics', 'Customer service', 'Customer support', 'Zendesk', 'Ticketing',
  'Project management', 'Product management', 'Agile', 'Recruiting', 'HR management',
  'Data entry', 'Administration', 'Procurement', 'Supply chain', 'Logistics',
  'Graphic design', 'Illustration', 'Video editing', 'UX research', 'Teaching',
  'Curriculum development', 'Instructional design', 'Patient care', 'Nursing',
  'Clinical research', 'Medical coding', 'Legal research', 'Compliance',
  'Translation', 'Localization', 'Research', 'Statistics', 'Quality assurance'
];

const aliases = {
  'Next.js': ['next.js', 'nextjs', 'next js'],
  'Node.js': ['node.js', 'nodejs', 'node js'],
  'PostgreSQL': ['postgresql', 'postgres'],
  'JavaScript': ['javascript', 'ecmascript'],
  'TypeScript': ['typescript'],
  'Kubernetes': ['kubernetes', 'k8s'],
  'REST': ['rest', 'restful'],
  'GCP': ['gcp', 'google cloud'],
  'CI/CD': ['ci/cd', 'continuous integration'],
  'Spring': ['spring boot', 'spring framework'],
  'HTML': ['html', 'html5'],
  'CSS': ['css', 'css3'],
  'Go': ['golang', 'go programming', 'go language']
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkills(text = '') {
  const original = String(text);
  const input = original.toLowerCase();
  return SKILLS.filter(skill => {
    // "Excel at" describes performance, and fraud warnings are not recruiting skills.
    if (skill === 'Excel') return /\bexcel\b/i.test(original.replace(/\bexcel\s+at\b/gi, ' '));
    if (skill === 'Recruiting') return /\brecruiting\b/i.test(original.replace(/\brecruiting\s+(?:fraud|scams?)\b/gi, ' '));
    // Lowercase "react" is often a verb in job descriptions.
    if (skill === 'React') return /\b(?:React|REACT)\b/.test(original) ||
      /\breact(?:\.js|js|\s+(?:developer|development|experience|skills?|framework|components?|hooks?|proficiency))\b/i.test(original) ||
      /\b(?:using|with)\s+react\b/i.test(original) ||
      /(?:^|[,/|])\s*react\s*(?:$|[,/|])/i.test(original);
    return (aliases[skill] || [skill.toLowerCase()]).some(alias => {
    const pattern = new RegExp('(^|[^a-z0-9])' + escapeRegex(alias) + '(?=$|[^a-z0-9])', 'i');
    return pattern.test(input);
    }) || (skill === 'Go' && (
      /\b(?:[Ii]n|[Uu]sing|[Ww]ith)\s+Go(?=\s*(?:[,;./]|or\b|and\b|for\b|to\b|$))/.test(original) ||
      /\b(?:Python|Java|Rust|JavaScript|TypeScript|C\+\+)\s*(?:,\s*(?:or\s+)?|\s+(?:or|and)\s+)Go\b/.test(original)
    ));
  });
}

// Conservative, explainable cues. Scope inline cues to the named skill.
export function classifySkillEvidence(description = '', title = '') {
  const evidence = new Map(extractSkills(title + ' ' + description).map(skill => [skill, new Set()]));
  const minimumSkills = new Set(), preferredSectionSkills = new Set();
  let section = null;
  let minimumSection = false;
  for (const line of String(description).split(/\n+/)) {
    const heading = line.trim().replace(/^[*>;\s\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]+/u, '')
      .replace(/[:\s]+$/, '').replace(/[’‘]/g, "'").toLowerCase();
    if (/^(requirements|required|required experience|required skills(?:\/abilities)?|required qualifications|education \/ required qualifications|minimum qualifications|minimum requirements|qualifications|about you|requisitos|requisitos esenciales|requisitos obrigatórios|requisitos essenciais|das bringst du mit|dein profil|who you are|role requirements \(must-have\)|what you need|must|must have|must-have qualifications|must have qualifications|must-haves|what (?:we are|we're) looking for(?: in you| in (?:a|an) .+)?|you're gonna crush it if|you're a perfect match if you have|what you'll bring|what you bring|what you will bring(?: as .+)?|skills and experience|you have these skills|we'd love to hear from you if you have)$/.test(heading)) {
      section = 'required'; minimumSection = /^minimum (?:requirements|qualifications)$/.test(heading); continue;
    }
    if (/^(preferred|preferred experience|preferred qualifications|preferred skills and experience|preferred ksa(?:'s|s)?|strongly preferred qualifications|preferred but not mandatory|preferred skills|desirable skills, knowledge, and experience|nice to haves?(?: qualifications)?|big advantage|advantage|bonus skills|bonus points|bonus points for|bonus points if you|strong plus|desired|additional skills we value|these skills are a bonus|requisitos valorables|diferenciais|bonus points \(preferred qualifications\))$/.test(heading)) {
      section = 'preferred'; minimumSection = false; continue;
    }
    if (/^(?:\w+ )?proficiency in$/.test(heading)) continue;
    if (section && /^(backend|frontend|back end|front end)$/.test(heading)) continue;
    if ((line.trim().endsWith(':') && heading.split(/\s+/).length <= 8) ||
        /^(responsibilities|what you(?:'ll| will) do(?: at .+)?|what you(?:'ll| will) achieve|about us|benefits|what we offer|about the role)$/.test(heading)) {
      section = null; minimumSection = false; continue;
    }
    for (const clause of line.split(/;|(?<!e\.g\.)(?<!i\.e\.)(?<=[.!?])\s+(?=[A-Z])/i)) {
      const skills = extractSkills(clause);
      if (!skills.length) continue;
      for (const skill of skills) {
        // Parenthesized lists commonly describe alternatives or examples.
        // Avoid promoting a listed option to an individual requirement.
        const withoutOptionLists = clause.replace(/\([^)]*\)/g, group =>
          (extractSkills(group).length > 1 && /,|\bor\b|\bexempl?\w*\b/i.test(group)) ||
          /\bor (?:similar|equivalent|other|another)\b/i.test(group) ? '' : group);
        if (!extractSkills(withoutOptionLists).includes(skill)) continue;
        const skillAliases = s => s === 'Go' ? [...aliases.Go, 'go'] : aliases[s] || [s.toLowerCase()];
        const names = skillAliases(skill).map(escapeRegex).join('|');
        const name = '(?<![a-z0-9])(?:' + names + ')(?![a-z0-9])';
        const after = '(?:\\s+(?:experience|knowledge|skills?|proficiency))?\\s*(?:is|are)?\\s*';
        const matches = cue => new RegExp(name + after + '(?:' + cue + ')\\b|\\b(?:' + cue + ')\\s+(?:(?:experience|knowledge|skills?|proficiency)\\s+(?:in|with|of)\\s+)?' + name, 'i').test(clause);
        const prior = '(?:(?:prior|previous|formal|professional)\\s+)?';
        const noSkillRequirement = new RegExp('\\bno\\s+' + prior + name + after + '(?:required|needed)\\b', 'i');
        const noExperienceRequirement = new RegExp('\\bno\\s+' + prior +
          '(?:experience|knowledge|skills?|proficiency|expertise|familiarity)\\s+(?:in|with|of)\\s+' +
          name + '\\s+(?:(?:is|are)\\s+)?(?:required|needed)\\b', 'i');
        const noRequirement = noSkillRequirement.test(clause) || noExperienceRequirement.test(clause);
        const optionalLine = /^\s*(?:helpful|useful|nice to have)\s*,?\s*but not required\s*:/i.test(line);
        const optionalList = /\b(?:but|although)\s+(?:expertise|experience|knowledge|proficiency)\s+(?:in|with)\s+(?:these|them)\s+(?:is|are)\s+not required\b/i.test(clause);
        const optional = matches('optional|not (?:strictly )?(?:required|necessary|essential|mandatory|needed|a requirement|a must)') ||
          noRequirement || optionalLine || optionalList;
        const preferredList = /\b(?:is|are) (?:an? )?(?:advantage|plus)\b/i.test(clause) &&
          /\b(?:familiarity|experience|knowledge) (?:with|of|in)\b/i.test(clause);
        const preferred = !optional && (matches('preferred|nice to have|a plus|desirable') ||
          preferredList || /^\s*[;>\s]*desejável experiência em\b/i.test(line));
        const required = matches('required|mandatory|must have|must know') && !optional;
        const labels = [optional && 'optional', preferred && 'preferred', required && 'required'].filter(Boolean);
        const withoutExamples = clause.replace(/\((?:e\.g\.|for example|such as|exemplo:)[^)]*\)/gi, '');
        const exampleOrProviderList = /\b(?:such as|for example|or comparable|or equivalent|or similar|or other|or another|any of the following|languages? like|geared toward|focused on)\b|\be\.g\.|\bcertifications?\b.{0,90}\b(?:from|by)\b/i.test(withoutExamples);
        if (!extractSkills(withoutExamples).includes(skill)) continue;
        const skillNames = skills.flatMap(skillAliases).map(escapeRegex).join('|');
        const alternativePattern = new RegExp('(?:' + skillNames + ')\\s+(?:or|and/or)\\s+(?:' + skillNames + ')(?![a-z0-9])', 'gi');
        const alternatives = [...clause.matchAll(alternativePattern)].some(match => new RegExp(name, 'i').test(match[0]));
        const listAlternative = /\b(?:[a-z0-9+#./-]+\s*,\s*)+[a-z0-9+#./-]+\s*,?\s+or\s+[a-z0-9+#./-]+/gi;
        const inAlternative = [...clause.matchAll(listAlternative)].some(match =>
          new RegExp(name, 'i').test(match[0]));
        if ((alternatives || (inAlternative && section !== 'preferred')) && !optional) continue;
        if (/\b(?:interest in learning|learn(?:ing)?)\s+/i.test(clause) && !labels.length) continue;
        // An unheaded qualification must directly connect the candidate's
        // experience or skills to this particular tool. Avoid promoting a
        // skill merely mentioned later in a broad description of the role.
        const qualificationPrefix = '^\\s*(?:[-*•]\\s*)?you (?:have|bring|possess)\\s+' +
          '(?:(?:strong|deep|solid|hands.on|proven|professional|practical|demonstrated)\\s+)*' +
          '(?:experience|knowledge|skills?|proficiency|expertise|familiarity)\\s+(?:in|with|of)\\s+' +
          '(?:(?:core|modern|production|using)\\s+)*';
        const codingProficiency = clause.match(/^\s*(?:[-*•]\s*)?(?:(?:strong|deep|solid|expert|advanced)\s+)?(?:coding|programming) proficiency in\s+([^—.;]+?)(?:\s*—|[.;]|$)/i);
        const proficiencyList = codingProficiency?.[1].trim().split(/\s*,\s*|\s+and\s+/i) || [];
        const explicitProficiency = proficiencyList.length > 0 && proficiencyList.every(item =>
          skills.some(s => skillAliases(s).some(alias => item.trim().toLowerCase() === alias.toLowerCase()))) &&
          proficiencyList.some(item => new RegExp('^' + name + '$', 'i').test(item.trim()));
        const candidateQualification = new RegExp(qualificationPrefix + name, 'i').test(clause) || explicitProficiency;
        const enthusiasmOnly = /^\s*(?:[-*•]\s*)?(?:a\s+)?(?:passion for|interest in|enthusiasm for)\b/i.test(clause);
        if (!labels.length && !exampleOrProviderList && !enthusiasmOnly) {
          if (section) {
            labels.push(section);
            // A skill embedded in a role or department name is not a
            // standalone minimum qualification.
            if (minimumSection && new RegExp(name + '\\s+(?:and|experience|knowledge|proficiency|skills?)\\b', 'i').test(clause)) minimumSkills.add(skill);
            if (section === 'preferred') preferredSectionSkills.add(skill);
          }
          else if (candidateQualification) labels.push('required');
        }
        for (const label of labels) evidence.get(skill)?.add(label);
      }
    }
  }
  return Object.fromEntries([...evidence].map(([skill, labels]) => [
    skill, labels.size === 1 ? [...labels][0] :
      labels.size === 2 && labels.has('required') && labels.has('preferred') &&
      minimumSkills.has(skill) && preferredSectionSkills.has(skill) ? 'required' : 'mentioned'
  ]));
}

export function skillCoverage(job, skills) {
  const known = new Set(skills);
  const mentions = job.skills || [];
  const matched = mentions.filter(skill => known.has(skill));
  const missing = mentions.filter(skill => !known.has(skill));
  return { matched, missing, total: mentions.length, ratio: mentions.length ? matched.length / mentions.length : 0 };
}

const countryAliases = {
  'united states': ['united states', 'usa', 'us', 'united states of america'],
  'united kingdom': ['united kingdom', 'uk', 'gb', 'great britain', 'united kingdom of great britain and northern ireland'],
  'india': ['india', 'in'],
  'canada': ['canada'], 'germany': ['germany'], 'france': ['france'],
  'australia': ['australia'], 'brazil': ['brazil'], 'japan': ['japan'],
  'colombia': ['colombia'], 'poland': ['poland'], 'panama': ['panama'],
  'slovakia': ['slovakia'], 'belarus': ['belarus'], 'estonia': ['estonia'],
  'ireland': ['ireland'], 'pakistan': ['pakistan'], 'netherlands': ['netherlands'],
  'spain': ['spain'], 'portugal': ['portugal'], 'italy': ['italy'],
  'singapore': ['singapore'], 'mexico': ['mexico'], 'new zealand': ['new zealand']
};
const countryByAlias = new Map(Object.entries(countryAliases)
  .flatMap(([country, aliases]) => aliases.map(alias => [alias, country])));
const canonicalCountry = value => countryByAlias.get(value) || value;

export function locationStatus(location, country) {
  const text = String(location || '').trim().toLowerCase();
  const target = String(country || '').trim().toLowerCase();
  if (!text || !target) return 'unknown';
  const exclusion = text.match(/\b(?:except|excluding|excluding residents of|not (?:available|eligible|open|hiring) (?:in|to|from)|not in)\b(.*)/);
  if (exclusion) {
    const aliases = countryAliases[canonicalCountry(target)] || [target];
    const escaped = aliases.filter(alias => alias.length > 2 || alias === 'us' || alias === 'uk' || alias === 'gb')
      .map(escapeRegex).join('|');
    if (escaped && new RegExp('(^|[^a-z])(?:' + escaped + ')(?=$|[^a-z])', 'i').test(exclusion[1])) return 'restricted';
    return 'unknown';
  }
  if (/^(worldwide|anywhere|global|all countries|anywhere in the world)$/.test(text)) return 'supported';
  const parts = text.split(/[,;|]/).map(part => part.trim().replace(/^and\s+/, '').replace(/\s+only$/, '')
    .replace(/^remote\s*[-–—]\s*/, '').replace(/\s*[-–—]\s*remote$/, '').replace(/^the netherlands$/, 'netherlands'));
  const targetCountry = canonicalCountry(target);
  const hasUnitedStatesContext = /\b(?:usa|united states(?: of america)?)\b/.test(text);
  const supported = parts.some(part => {
    if (targetCountry === 'india' && part === 'in' && hasUnitedStatesContext) return false;
    return part === targetCountry || canonicalCountry(part) === targetCountry && countryByAlias.has(part);
  });
  if (supported) return 'supported';
  if (parts.every(part => countryByAlias.has(part))) return 'restricted';
  return 'unknown';
}

// Requirement mode excludes postings without an explicit detected requirement.
// It never treats missing evidence as a satisfied requirement.
export function simulationSkills(job, mode = 'mentions') {
  const skills = Array.isArray(job.skills) ? [...new Set(job.skills)] : [];
  return mode === 'required' ? skills.filter(skill => job.skillEvidence?.[skill] === 'required') : skills;
}

export function simulate(jobs, baseSkills, addedSkills, country, mode = 'mentions') {
  const expanded = [...new Set([...baseSkills, ...addedSkills])];
  const local = jobs.filter(job => locationStatus(job.location, country) === 'supported' && simulationSkills(job).length > 0);
  const eligible = local.filter(job => simulationSkills(job, mode).length > 0);
  const covered = (job, skills) => simulationSkills(job, mode).every(skill => skills.includes(skill));
  const before = eligible.filter(job => covered(job, baseSkills));
  const after = eligible.filter(job => covered(job, expanded));
  const prior = new Set(before.map(job => job.id));
  return { before, after, unlocked: after.filter(job => !prior.has(job.id)), eligibleCount: eligible.length,
    excludedNoSignals: local.length - eligible.length };
}

export function candidateSkills(jobs, baseSkills, country, limit = 8, mode = 'mentions') {
  const counts = new Map();
  for (const job of jobs) {
    if (locationStatus(job.location, country) !== 'supported') continue;
    for (const skill of simulationSkills(job, mode).filter(skill => !baseSkills.includes(skill))) {
      counts.set(skill, (counts.get(skill) || 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([skill]) => skill);
}

export function recommendSkills(jobs, baseSkills, country, budget, costs, candidates, mode = 'mentions') {
  const options = [...new Set(candidates)].filter(skill => !baseSkills.includes(skill)).slice(0, 10);
  const hourScale = 10_000_000_000;
  const toUnits = value => Math.round(Number(value) * hourScale);
  const toHours = units => units / hourScale;
  const budgetUnits = toUnits(budget);
  let best = { skills: [], hours: 0, unlocked: 0 };
  for (let mask = 1; mask < 2 ** options.length; mask++) {
    const skills = options.filter((_, i) => (mask & (1 << i)) !== 0);
    const hoursUnits = skills.reduce((sum, skill) => sum + toUnits(Math.max(1, Number(costs[skill]) || 20)), 0);
    if (hoursUnits > budgetUnits) continue;
    const hours = toHours(hoursUnits);
    const unlocked = simulate(jobs, baseSkills, skills, country, mode).unlocked.length;
    if (unlocked > best.unlocked || (unlocked === best.unlocked && hours < best.hours)) {
      best = { skills, hours, unlocked };
    }
  }
  return best;
}

// Compare a bounded set of budgets using the same candidate pool and coverage basis.
// Leave-one-out counts describe the contribution of each skill in this plan.
export function compareLearningBudgets(jobs, baseSkills, country, budget, costs, candidates, mode = 'mentions') {
  const available = Number.isFinite(Number(budget)) ? Math.max(0, Math.min(1000, Number(budget))) : 0;
  const budgets = [...new Set([Math.floor(available / 2), available, Math.min(1000, available * 2)])];
  return budgets.map(hoursAvailable => {
    const plan = recommendSkills(jobs, baseSkills, country, hoursAvailable, costs, candidates, mode);
    const contributions = plan.skills.map(skill => {
      const without = plan.skills.filter(selected => selected !== skill);
      const remaining = simulate(jobs, baseSkills, without, country, mode).unlocked.length;
      return { skill, postingsLost: plan.unlocked - remaining };
    });
    return { ...plan, hoursAvailable, contributions };
  });
}

export function normalizeText(html = '') {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
  const decoded = String(html)
    .replace(/<\/(p|div|li|h[1-6]|br)>|<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, entity) => {
      if (entity[0] === '#') {
        const value = entity[1]?.toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : ' ';
      }
      return entities[entity.toLowerCase()] ?? ' ';
    })
  // Some public feeds encode HTML tags as entities. Preserve block boundaries
  // when those tags appear after decoding.
  return decoded
    .replace(/<\/(?:p|div|li|h[1-6])\s*>|<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/?(?:p|div|li|h[1-6]|ul|ol|strong|em|span|a)\b[^>]*>/gi, ' ')
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n\s*\n/g, '\n').trim();
}

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch { return ''; }
}

export function makeJob({ source, sourceId, title, company, location, description, url, publishedAt, type, remote, category }) {
  const cleanDescription = normalizeText(description).slice(0, 18000);
  const cleanUrl = safeUrl(url);
  if (!sourceId || !title || !company || !cleanUrl) return null;
  return {
    id: source.toLowerCase() + ':' + String(sourceId),
    source, title: normalizeText(title), company: normalizeText(company),
    location: normalizeText(location || 'Unspecified'), description: cleanDescription,
    url: cleanUrl, publishedAt: publishedAt || null, type: type || 'Not specified', remote: remote ?? null,
    field: classifyField(title, category), category: normalizeText(category || ''),
    skills: extractSkills(title + ' ' + cleanDescription),
    skillEvidence: classifySkillEvidence(cleanDescription, title)
  };
}

export function deduplicate(jobs) {
  const seenIds = new Set();
  const seenKeys = new Set();
  return jobs.filter(job => {
    if (!job || seenIds.has(job.id)) return false;
    const key = [job.company, job.title, job.location].map(x => x.toLowerCase().replace(/[^a-z0-9]/g, '')).join('|');
    if (seenKeys.has(key)) return false;
    seenIds.add(job.id);
    seenKeys.add(key);
    return true;
  });
}
