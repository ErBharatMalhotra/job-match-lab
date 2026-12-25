import { describe, expect, it } from 'vitest';
import { optimizeObservedResilience } from '../src/lib/observed-resilience.js';
import { planningDataKey } from '../src/lib/decision.js';

const now = Date.parse('2026-12-25T12:00:00Z');
const profile = { country: 'India', skills: ['SQL'] };
const options = { now, budget: 20, basis: 'required' };
const observation = (source, title, skills) => ({ id: source + title, source, title, company: 'Example',
  location: 'India', url: 'https://example.com/' + source, feedState: 'seen', lastSeenAt: '2026-12-25T11:00:00Z',
  skills, skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])) });

describe('observed continuity optimization', () => {
  it('prefers alternate coverage over a primary-only source split', () => {
    const jobs = [
      ...['One', 'Two'].map(title => ({ ...observation('A', title, ['SQL', 'Python']),
        alternates: [observation('B', title, ['SQL', 'Python'])] })),
      observation('A', 'Three', ['SQL', 'Rust']), observation('B', 'Four', ['SQL', 'Rust'])
    ];
    const result = optimizeObservedResilience(jobs, profile, options,
      [{ skill: 'Python', hours: 20 }, { skill: 'Rust', hours: 20 }], ['Rust']);
    expect(result).toMatchObject({ available: true, skills: ['Python'], count: 2, floor: 2,
      currentCount: 2, currentFloor: 1 });
  });

  it('matches direct enumeration on varied independent fixtures', () => {
    let seed = 83;
    const random = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 12) % n; };
    const skills = ['Python', 'Rust', 'React', 'Docker'];
    const candidates = skills.map(skill => ({ skill, hours: 1 }));
    for (let trial = 0; trial < 40; trial++) {
      const jobs = Array.from({ length: 8 }, (_, i) => {
        const title = 'Role ' + i, source = ['A', 'B', 'C'][random(3)];
        const cues = () => ['SQL', ...skills.filter(() => random(2) === 1)];
        const job = observation(source, title, cues());
        job.alternates = ['A', 'B', 'C'].filter(s => s !== source && random(2)).map(s => observation(s, title, cues()));
        return job;
      });
      const result = optimizeObservedResilience(jobs, profile, { ...options, budget: 2 }, candidates, []);
      if (!result.available) continue;
      let best = { floor: 0, count: 0, hours: 0, mask: 0 };
      for (let mask = 1; mask < 16; mask++) {
        const selected = skills.filter((_, i) => mask & (1 << i));
        if (selected.length > 2) continue;
        const known = new Set([...profile.skills, ...selected]);
        const covered = jobs.filter(j => j.skills.some(s => !profile.skills.includes(s)) && j.skills.every(s => known.has(s)));
        const sources = new Set(jobs.flatMap(j => [j, ...j.alternates].map(o => o.source)));
        const floor = Math.min(...[...sources].map(removed => covered.filter(j => [j, ...j.alternates]
          .some(o => o.source !== removed && o.skills.every(s => known.has(s)))).length));
        const plan = { floor, count: covered.length, hours: selected.length, mask };
        if (plan.floor > best.floor || plan.floor === best.floor && (plan.count > best.count ||
          plan.count === best.count && plan.hours < best.hours)) best = plan;
      }
      expect(result).toMatchObject({ floor: best.floor, count: best.count, hours: best.hours,
        skills: skills.filter((_, i) => best.mask & (1 << i)) });
    }
  });
  it('excludes alternate sightings outside scope or without a successful observation', () => {
    const primary = observation('A', 'Analyst (Remote)', ['SQL', 'Python']);
    primary.alternates = [observation('B', 'Analyst', ['SQL', 'Python']),
      { ...observation('C', 'Analyst (Remote)', ['SQL', 'Python']), lastSeenAt: null },
      observation('D', 'Analyst (Remote)', ['SQL', 'Rust'])];
    const other = observation('E', 'Other Remote', ['SQL', 'Rust']);
    const result = optimizeObservedResilience([primary, other], profile, { ...options, query: 'remote' },
      [{ skill: 'Python', hours: 20 }, { skill: 'Rust', hours: 20 }], ['Python']);
    expect(result).toMatchObject({ available: true, floor: 0, count: 1, currentFloor: 0 });
  });
  it('reports unavailable when fewer than two providers can be observed', () => {
    const result = optimizeObservedResilience([observation('A', 'Role', ['SQL', 'Python'])], profile,
      options, [{ skill: 'Python', hours: 20 }], []);
    expect(result.available).toBe(false);
  });
  it('matches direct scoring with mixed observation quality and incomplete candidate coverage', () => {
    let seed = 153;
    const random = n => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) % n;
    };
    const skills = ['Python', 'Rust', 'React'];
    const candidates = skills.map((skill, i) => ({ skill, hours: i + 1 }));
    const recent = Date.parse('2026-12-25T11:00:00Z');
    const fresh = o => {
      const seen = Date.parse(o.lastSeenAt || o.lastCheckedAt || '');
      return Number.isFinite(seen) && seen <= now + 300000 && now - seen <= 172800000 &&
        (!o.feedState || o.feedState === 'seen') && !(Date.parse(o.expiresAt || '') <= now);
    };
    const validObservation = o => fresh(o) && o.feedState === 'seen' &&
      Number.isFinite(Date.parse(o.lastSeenAt || '')) && !!o.source?.trim() &&
      o.url.startsWith('https://') && o.location === 'India' && o.skills.length > 0;
    let compared = 0;
    for (let trial = 0; trial < 80; trial++) {
      const make = (source, title) => {
        const cues = ['SQL', ...[...skills, 'Docker'].filter(() => random(3) === 0)];
        const item = observation(source, title, cues);
        const variant = random(18);
        if (variant === 1) item.lastSeenAt = new Date(now - 200000000).toISOString();
        if (variant === 2) item.lastSeenAt = new Date(now + 600000).toISOString();
        if (variant === 3) item.feedState = 'source_unavailable';
        if (variant === 4) item.url = 'javascript:alert(1)';
        if (variant === 5) item.expiresAt = new Date(now - 1).toISOString();
        if (variant === 6) item.location = 'Canada';
        if (variant === 7) { item.lastSeenAt = null; item.lastCheckedAt = new Date(recent).toISOString(); }
        if (variant === 8) item.source = ' ';
        return item;
      };
      const jobs = Array.from({ length: 12 }, (_, i) => {
        const title = 'Role ' + i, job = make(['A', 'B', 'C'][random(3)], title);
        job.alternates = Array.from({ length: 2 }, () => make(['A', 'B', 'C'][random(3)], random(5) ? title : 'Other'));
        return job;
      });
      const eligible = jobs.filter(j => fresh(j) && j.location === 'India' && j.skills.some(s => s !== 'SQL') &&
        j.skills.every(s => s === 'SQL' || skills.includes(s)));
      const observations = j => [j, ...j.alternates].filter(o => validObservation(o) &&
        o.title === j.title && o.company === j.company && o.location === j.location &&
        o.skills.every(s => s === 'SQL' || skills.includes(s)));
      const sources = new Set(eligible.flatMap(j => observations(j).map(o => o.source.trim().toLowerCase())));
      const result = optimizeObservedResilience(jobs, profile, { ...options, budget: 3 }, candidates, []);
      if (sources.size < 2) { expect(result.available).toBe(false); continue; }
      compared++;
      let best = { floor: 0, count: 0, hours: 0, mask: 0 };
      for (let mask = 1; mask < 8; mask++) {
        const chosen = candidates.filter((_, i) => mask & (1 << i));
        const hours = chosen.reduce((n, c) => n + c.hours, 0);
        if (hours > 3) continue;
        const known = new Set(['SQL', ...chosen.map(c => c.skill)]);
        const covered = eligible.filter(j => j.skills.every(s => known.has(s)));
        const floor = Math.min(...[...sources].map(removed => covered.filter(j => observations(j)
          .some(o => o.source.trim().toLowerCase() !== removed && o.skills.every(s => known.has(s)))).length));
        const value = { floor, count: covered.length, hours, mask };
        if (floor > best.floor || floor === best.floor && (value.count > best.count ||
          value.count === best.count && hours < best.hours)) best = value;
      }
      expect(result).toMatchObject({ available: true, floor: best.floor, count: best.count, hours: best.hours,
        skills: skills.filter((_, i) => best.mask & (1 << i)) });
    }
    expect(compared).toBeGreaterThan(40);
  });
  it('invalidates a plan when alternate evidence changes', () => {
    const job = { ...observation('A', 'Role', ['SQL', 'Python']), alternates: [observation('B', 'Role', ['SQL'])] };
    const changed = structuredClone(job);
    changed.alternates[0].skills.push('Python');
    expect(planningDataKey([changed], now)).not.toBe(planningDataKey([job], now));
    const refreshed = structuredClone(job);
    refreshed.alternates[0].lastSeenAt = '2026-12-25T11:30:00Z';
    expect(planningDataKey([refreshed], now)).toBe(planningDataKey([job], now));
  });
});
