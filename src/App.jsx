import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, GraduationCap, ScanText, ArrowUpRight, Bell, Bookmark, Box, BriefcaseBusiness, Check, ChevronDown, CircleHelp, ClipboardList, Compass, FileText, FlaskConical, Globe2, LayoutDashboard, MapPin, Menu, PanelLeftClose, Search, Settings2, Target, X } from 'lucide-react';
import ListingSkillReview from './ListingSkillReview.jsx';
import ListingReviewImpact from './ListingReviewImpact.jsx';
import { applyListingReview, updateListingReview, validListingReviews } from './lib/listing-skill-review.js';
import { BACKUP_KEYS, restoreWorkspaceBackup } from './lib/workspace-backup.js';
import { createWorkspaceWriter } from './lib/workspace-persistence.js';
import { readPublicIndexCache, validPublicIndex, writePublicIndexCache } from './lib/public-index-cache.js';
import ApplicationActivity from './ApplicationActivity.jsx';
import ApplicationListingReview from './ApplicationListingReview.jsx';
import SubmissionReceipts from './SubmissionReceipts.jsx';
import { adoptApplicationListing, reviewApplicationListing } from './lib/application-listing-review.js';
import { APPLICATION_STATUSES, changeApplicationStatus, createApplication, followUpState, localDay } from './lib/application-activity.js';
import { applicationQueue } from './lib/application-queue.js';
import BudgetFrontier from './BudgetFrontier.jsx';
import SkillPlanStability from './SkillPlanStability.jsx';
import EstimateRisk from './EstimateRisk.jsx';
import PlanEvidence from './PlanEvidence.jsx';
import ProviderContinuity from './ProviderContinuity.jsx';
import ObservedResilience from './ObservedResilience.jsx';
import EmployerConcentration from './EmployerConcentration.jsx';
import RefinedPlan from './RefinedPlan.jsx';
import OpportunityReview from './OpportunityReview.jsx';
import { indexFreshness, sourceHealth } from './lib/feed-audit.js';
import { fullSyncTime } from './lib/targeted-feed-recovery.js';
import { OpportunityScenarios, SkillEvidence } from './OpportunityScenarios.jsx';
import { COUNTRIES as countries } from './lib/scenarios.js';
import indexUrl from './data/jobs.json?url';
import { SKILLS, candidateSkills, compareLearningBudgets, extractSkills, locationStatus, safeUrl, simulate, simulationSkills, skillCoverage } from './lib/matching.js';
import { isExplicitlyExpired, postingFreshness } from './lib/freshness.js';
import { suggestWording } from './lib/resume.js';
import { deferredWorkspace } from './deferredWorkspace.jsx';
import ResumeEvidenceCheck from './ResumeEvidenceCheck.jsx';
import SkillGapActions from './SkillGapActions.jsx';
import { skillGapAction } from './lib/skill-gap-action.js';
import { finalizeProfileEdit, mergeImportedProfile, profileEditDraft } from './lib/resume-profile.js';
import { JOB_FIELDS, jobField } from './lib/fields.js';
import { SOURCE_URLS } from './lib/sources.js';
import { EXTERNAL_STARTUP_BOARDS } from './lib/external-job-boards.js';
import { groupListings, listingForApplication, listingForSource, sourceObservation } from './lib/listings.js';
import { sourceConflicts } from './lib/source-conflicts.js';
import DecisionReplay from './DecisionReplay.jsx';
import { validDecisionReplay } from './lib/decision-replay.js';
import { applicationMatches, savedApplicationId, wasSubmitted } from './lib/application-duplicates.js';
import { searchRecovery } from './lib/search-recovery.js';
import { decisionBrief } from './lib/decision-brief.js';
import { buildDecision, decisionSettings, planningDataKey } from './lib/decision.js';
import { rankSearchResults, matchesSearch, markSearchSeen, newSearchMatches, searchKey } from './lib/saved-searches.js';
import { accountRequest, clearAccountWorkspace, loadAccount, notifyAccountChange, readGuestProfile, workspaceKey } from './lib/account-workspace.js';
import FirstSteps from './FirstSteps.jsx';
import './styles.css';
import './workspace-design.css';

const CareerVisualization = React.lazy(() => import('./CareerVisualization.jsx'));
const ApplicationKit = deferredWorkspace(() => import('./ApplicationKit.jsx'), 'application kit');
const WorkspaceBackup = deferredWorkspace(() => import('./WorkspaceBackup.jsx'), 'backup options');
const ResumeProfileImport = deferredWorkspace(() => import('./ResumeProfileImport.jsx'), 'resume import');
const PracticeLab = deferredWorkspace(() => import('./PracticeLab.jsx'), 'assessment practice');
const AtsChecker = deferredWorkspace(() => import('./AtsChecker.jsx'), 'ATS checker');
const EMPTY_SKILLS = [];

function VisualViews({ views, ...props }) {
  const [active, setActive] = useState(null);
  return <div className={'career-viz-launcher' + (active ? ' is-open' : '')}>
    <div className="viz-launch-buttons">{views.map(([type, label]) =>
      <button key={type} className="button secondary" aria-expanded={active === type}
        onClick={() => setActive(old => old === type ? null : type)}><Box size={15}/> {label}</button>)}</div>
    {active && <React.Suspense fallback={<p role="status">Loading 3D view…</p>}>
      <CareerVisualization key={active} type={active} {...props}/>
    </React.Suspense>}
  </div>;
}

const initialProfile = {
  name: 'Sample profile', country: 'India', isSample: true,
  skills: ['JavaScript', 'TypeScript', 'React', 'Git'],
  bullets: ['Built a responsive React dashboard with reusable components.']
};
const pages = [
  ['start', 'Start here', LayoutDashboard],
  ['discover', 'Job explorer', Compass],
  ['searches', 'Saved searches', Bell],
  ['decision', 'Apply or learn', Target],
  ['simulator', 'Skill simulator', FlaskConical],
  ['applications', 'Applications', BriefcaseBusiness],
  ['kit', 'Application kit', ClipboardList],
  ['resume', 'Resume studio', FileText],
  ['ats', 'ATS checker', ScanText],
  ['practice', 'Assessment practice', GraduationCap]
];
function pageFromHash() {
  const id = window.location.hash.slice(1);
  return pages.some(([key]) => key === id) ? id : 'start';
}
const statusNames = { supported: 'Location supported', restricted: 'Location restricted', unknown: 'Location unclear' };
const freshnessNames = {
  recent: 'Recently observed', stale: 'Observation is older than 48 hours',
  not_in_latest_feed: 'Not in the latest feed', source_unavailable: 'Source check failed', unknown: 'Observation time unknown'
};
function savedListingId(job, saved, source = 'all') { return savedApplicationId(job, saved, source); }
function observedDate(job) {
  const date = new Date(job.lastSeenAt || job.lastCheckedAt);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString();
}
const colors = ['#326b60', '#41677e', '#77553e', '#516476', '#566a4d', '#655771'];

function readLocal(key, fallback) {
  try {
    const value = localStorage.getItem(workspaceKey(key));
    const parsed = value ? JSON.parse(value) : null;
    return parsed && typeof parsed === typeof fallback && !Array.isArray(parsed) ? parsed : fallback;
  }
  catch { return fallback; }
}
function useDialogFocus(ref, onClose, active = true) {
  const closeRef = useRef(onClose);
  const returnFocusRef = useRef(null);
  closeRef.current = onClose;
  useEffect(() => {
    if (!active) return;
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.contains(document.activeElement)) returnFocusRef.current = document.activeElement;
    const previous = returnFocusRef.current;
    const focusable = () => [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')];
    (dialog.querySelector('input') || focusable()[0])?.focus();
    const handleKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      requestAnimationFrame(() => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        if (previous?.isConnected && previous.getClientRects().length && getComputedStyle(previous).visibility !== 'hidden') previous.focus();
        else document.querySelector('.mobile-menu')?.focus();
        if (returnFocusRef.current === previous) returnFocusRef.current = null;
      });
    };
  }, [ref, active]);
}
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
}
function colorFor(name) {
  return colors[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length];
}
function CompanyMark({ name, large = false }) {
  return <span className={'company-mark' + (large ? ' large' : '')} style={{ '--mark': colorFor(name) }}>{initials(name)}</span>;
}
function Pill({ children, tone = 'neutral' }) {
  return <span className={'pill ' + tone}>{children}</span>;
}
function WorkspaceMark() {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none">
    <path d="M7 9h13l-3 5H7zM7 17h18l-3 5H7z" fill="currentColor"/>
  </svg>;
}
function ProfileModal({ profile, onClose, onSave }) {
  const [draft, setDraft] = useState(() => profileEditDraft(profile));
  const [skillQuery, setSkillQuery] = useState('');
  const [importNotice, setImportNotice] = useState(false);
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, onClose);
  const toggle = skill => setDraft(d => ({ ...d, skills: d.skills.includes(skill) ? d.skills.filter(x => x !== skill) : [...d.skills, skill] }));
  return <div className="overlay" onMouseDown={onClose}>
    <section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onMouseDown={e => e.stopPropagation()}>
      <div className="modal-head"><div><div className="eyebrow">YOUR PROFILE</div><h2 id="profile-title">Edit your profile</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
      <p className="muted">Changes stay in this browser until you choose to save profile settings to your account. Confirm only skills you actually have.</p>
      {profile.isSample && <p className="fine">Example skills and experience are cleared for your new profile.</p>}
      <ResumeProfileImport currentProfile={draft} onApply={parsed => {
        const next = mergeImportedProfile(draft, parsed);
        setDraft(next);
        setImportNotice(true);
      }}/>
      {importNotice && <p className="notice" role="status">Import added to this draft. Review the country and confirmed skills, then select Save profile to keep your changes.</p>}
      <div className="form-grid"><label>Display name<input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })}/></label>
      <label>Country<select aria-label="Country" value={draft.country} onChange={e => setDraft({ ...draft, country: e.target.value })}>
        <option value="" disabled>Select country</option>{countries.map(c => <option key={c}>{c}</option>)}</select></label></div>
      <label className="field-label">Confirmed skills</label>
      <input className="skill-search" aria-label="Filter confirmed skills" placeholder="Filter skills" value={skillQuery} onChange={e => setSkillQuery(e.target.value)}/>
      <div className="skill-picker">{SKILLS.filter(skill => skill.toLowerCase().includes(skillQuery.toLowerCase())).map(skill => <button key={skill} aria-pressed={draft.skills.includes(skill)} className={'skill-chip ' + (draft.skills.includes(skill) ? 'active' : '')} onClick={() => toggle(skill)}>{draft.skills.includes(skill) && <Check size={13}/>} {skill}</button>)}</div>
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={!draft.country} onClick={() => onSave(finalizeProfileEdit(draft))}>Save profile</button></div>
    </section>
  </div>;
}
const accountProviders = [['google', 'Google'], ['github', 'GitHub'], ['linkedin', 'LinkedIn']];
function AccountModal({ account, accountUnavailable, onRetryAccount, profile, setProfile, onClose, onAccount, onEdit, initialNotice, workspace }) {
  const ref = useRef(null);
  const [notice, setNotice] = useState(initialNotice || '');
  const [busy, setBusy] = useState(false);
  const [clearDevice, setClearDevice] = useState(false);
  const [confirm, setConfirm] = useState('');
  const user = account?.user;
  useDialogFocus(ref, onClose);
  const run = async action => {
    setBusy(true); setNotice('');
    try { await action(); } catch (error) { setNotice(error.code === 'account_changed'
      ? 'The signed-in account changed. Reload this page before making changes.' : error.code === 'reauth_required'
      ? 'Sign out and sign in again before deleting your account.' : 'Account request failed. Please try again.'); }
    finally { setBusy(false); }
  };
  const settings = p => ({ name: p.name, country: p.country, skills: p.skills });
  const applySettings = p => setProfile(old => ({ ...old, ...settings(p), isSample: !!p.isSample }));
  const signOut = () => run(async () => {
    await accountRequest('logout', 'POST', undefined, user.id);
    if (clearDevice) { try { clearAccountWorkspace(user.id); } catch { /* Storage may be blocked. */ } }
    notifyAccountChange();
    window.location.replace('/');
  });
  const deleteAccount = () => run(async () => {
    await accountRequest('delete', 'POST', { confirm: 'DELETE' }, user.id);
    try { clearAccountWorkspace(user.id); } catch { /* Storage may be blocked. */ }
    notifyAccountChange();
    window.location.replace('/');
  });
  return <div className="overlay" onMouseDown={onClose}>
    <section ref={ref} className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" onMouseDown={e => e.stopPropagation()}>
      <div className="modal-head"><div><div className="eyebrow">PRIVATE WORKSPACE</div><h2 id="account-title">{user ? 'Your account' : 'Sign in to Job Match Lab'}</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Close account"><X size={19}/></button></div>
      {accountUnavailable && <div className="notice" role="status">
        Account service is unavailable. Your local workspace remains available.
        <button className="button secondary" disabled={busy} onClick={() => run(async () => {
          const recovered = await onRetryAccount();
          setNotice(recovered ? 'Account service is available.' : 'Account service is still unavailable. Try again later.');
        })}>Retry account service</button>
      </div>}
      {user ? <>
        <p className="muted">Signed in as <b>{user.name}</b>. Your workspace is separate from other accounts.</p>
        <h3>Profile settings</h3>
        <p className="fine">Save only your display name, country and confirmed skills to your account. Resumes and applications stay in this browser.</p>
        <div className="account-actions">
          {profile.isSample && <button className="button secondary" onClick={onEdit}>Set up your profile</button>}
          <button className="button primary" disabled={busy || profile.isSample} onClick={() => run(async () => {
            const result = await accountRequest('profile', 'PUT', settings(profile), user.id);
            onAccount(old => ({ ...old, profile: result.profile })); setNotice('Profile settings saved to your account.');
          })}>Save profile to account</button>
          {account.profile && <button className="button secondary" disabled={busy} onClick={() => {
            applySettings(account.profile); setNotice('Account profile settings loaded into this browser.');
          }}>Load account profile</button>}
          {readGuestProfile() && <button className="button secondary" disabled={busy} onClick={() => {
            const guest = readGuestProfile();
            if (guest) { applySettings(guest); setNotice('Guest profile settings copied locally. Save to account to sync.'); }
          }}>Copy guest profile settings</button>}
        </div>
        <h3>Connected sign-in methods</h3>
        <p className="fine">Connecting a method or deleting an account requires a sign-in within the last 15 minutes.</p>
        <div className="account-actions">{accountProviders.map(([id, label]) => account.linked.includes(id)
          ? <span className="pill green" key={id}>{label} connected</span>
          : account.available.includes(id) && <form key={id} method="post" action={'/api/auth/' + id + '/start?expected_user_id=' + encodeURIComponent(user.id)}>
            <button className="button secondary" disabled={busy}>Connect {label}</button></form>)}</div>
        <label className="account-check"><input type="checkbox" checked={clearDevice} onChange={e => setClearDevice(e.target.checked)}/>
          Remove this account's local workspace from this browser when signing out</label>
        <button className="button secondary" disabled={busy} onClick={signOut}>Sign out</button>
        <details className="account-delete"><summary>Delete account</summary>
          <p className="fine">Deletes your server account and saved profile settings, and removes this account's workspace from this browser. Other devices retain their local data.</p>
          <label className="field-label">Type DELETE to confirm<input value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="off"/></label>
          <button className="button secondary" disabled={busy || confirm !== 'DELETE'} onClick={deleteAccount}>Delete account permanently</button>
        </details>
      </> : <>
        <p className="muted">Sign in to keep your profile settings available across devices. You can also continue using the local workspace.</p>
        {!accountUnavailable && <div className="account-actions">{accountProviders.map(([id, label]) => account?.available?.includes(id)
          ? <a className="button secondary" key={id} href={'/api/auth/' + id + '/start'}>Continue with {label}</a>
          : <button className="button secondary" key={id} disabled>{label} · setup pending</button>)}</div>}
      </>}
      <WorkspaceBackup workspace={workspace} onRestore={backup => {
        restoreWorkspaceBackup(backup, localStorage, workspaceKey);
        window.location.reload();
      }}/>
      {notice && <p className="fine" role="status">{notice}</p>}
    </section>
  </div>;
}
function JobRow({ job, profile, selected, onSelect, saved, now, source = 'all' }) {
  const selectedJob = listingForSource(job, source);
  const coverage = skillCoverage(selectedJob, profile.skills);
  const observation = sourceObservation(job, source) || job;
  const freshness = postingFreshness(observation, now);
  return <button aria-pressed={selected} className={'job-row ' + (selected ? 'selected' : '')} onClick={onSelect}>
    <CompanyMark name={job.company}/>
    <span className="job-row-content">
      <span className="job-title">{selectedJob.title}</span>
      <span className="company-name">{selectedJob.company}</span>
      <span className="row-meta"><span><MapPin size={13}/> {selectedJob.location}</span><span><Globe2 size={13}/> {observation.source}</span><span>{jobField(selectedJob)}</span></span>
      {freshness !== 'recent' && <span className="freshness-note">{freshnessNames[freshness]}</span>}
    </span>
    <span className="row-right">{saved && <Bookmark size={15} fill="currentColor"/>}
      <span className="match-number">{profile.isSample ? '—' : coverage.total ? Math.round(coverage.ratio * 100) + '%' : '—'}</span>
      <small>{profile.isSample ? 'Set profile' : 'skill overlap'}</small></span>
  </button>;
}
function Detail({ job:group, profile, saved, onSave, onResume, onKit, onBack, detailRef, now, source = 'all', onSource, onEdit, onReview, onResetReview }) {
  if (!group) return <aside className="detail panel empty">Select a job to see its details.</aside>;
  const observation = sourceObservation(group, source) || group;
  const job = listingForSource(group, source);
  const otherObservations = [group, ...(group.alternates || [])].filter(item => item.id !== observation.id);
  const coverage = skillCoverage(job, profile.skills);
  const location = locationStatus(job.location, profile.country);
  const freshness = postingFreshness(observation, now);
  const comparison = sourceConflicts(group, profile.skills);
  return <aside ref={detailRef} tabIndex={-1} aria-label="Job details" className="detail panel">
    <button className="text-button mobile-back" onClick={onBack}>← Back to results</button>
    <div className="detail-top"><CompanyMark name={job.company} large/><button className={'icon-button ' + (saved ? 'is-saved' : '')} onClick={onSave} aria-label={saved ? 'Unsave application' : 'Save application'}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/></button></div>
    <div className="detail-company">{job.company}</div><h2>{job.title}</h2>
    <div className="detail-meta"><Pill tone="purple"><Globe2 size={13}/> Remote</Pill><Pill><MapPin size={13}/> {job.location}</Pill><Pill>{jobField(job)}</Pill></div>
    <div className="detail-actions"><button className="button primary" onClick={onResume}><FileText size={16}/> Tailor resume</button><a className="button secondary" href={safeUrl(observation.url)} target="_blank" rel="noreferrer">View source <ArrowUpRight size={15}/></a></div>
    <button className="button secondary kit-open" onClick={onKit}><ClipboardList size={15}/> Open application kit</button>
    <p className="fine">Opening a kit saves the role to Applications in this browser.</p>
    <OpportunityReview job={job} profile={profile} now={now} onEdit={onEdit}/>
    {SOURCE_URLS[observation.source] && <p className="fine">{['RemoteJobs.org', 'Dev Global Jobs'].includes(observation.source) ? 'Powered by ' : 'Source · '}<a href={SOURCE_URLS[observation.source]} target="_blank" rel="noreferrer">{observation.source}</a></p>}
    {observation.source === 'USAJOBS' && <p className="fine">Independent workspace. Not operated or endorsed by OPM or USAJOBS.
      {' '}Verify eligibility and application instructions on the official announcement.</p>}
    {otherObservations.length > 0 && <div className="detail-section"><h3>Other sources for this role</h3>
      <p className="fine">Matching title, company and location suggests a possible match. Inspect each source separately before applying.</p>
      <p className="fine" role="status">Showing evidence from {observation.source}. The results filter remains unchanged.</p>
      <label className="field-label">Inspect source evidence<select value={observation.source} onChange={e => onSource(e.target.value)}>
        {[group, ...(group.alternates || [])].map(item => <option key={item.id} value={item.source}>{item.source}</option>)}
      </select></label>
      {otherObservations.map(alternate => <div className="fine" key={alternate.id}><a href={safeUrl(alternate.url)} target="_blank" rel="noreferrer">{alternate.source} <ArrowUpRight size={12}/></a>
        {' '}· {freshnessNames[postingFreshness(alternate, now)]} · Last observed {observedDate(alternate)}.</div>)}
    </div>}
    {comparison.conflicts.length > 0 && <section className="detail-section" aria-label="Source requirement disagreements">
      <h3>Source requirement disagreements</h3>
      <p className="fine">Possible matching roles have different extracted requirement labels. Verify the original listings before deciding.</p>
      {comparison.conflicts.map(conflict => <div key={conflict.skill} className="fine">
        <strong>{conflict.skill}</strong>{!profile.isSample && <> · {conflict.confirmed ? 'In your confirmed skills' : 'Not in your confirmed skills'}</>}
        {conflict.signals.map(signal => <div key={signal.source}>
          <a href={safeUrl(signal.url)} target="_blank" rel="noreferrer">{signal.source}</a> · {signal.label}{signal.locallyReviewed ? ' · my review' : ' · indexed cue'}
        </div>)}
      </div>)}
      <p className="fine">Required-skill comparisons use each source separately. Missing cues are unknown and are not disagreements.</p>
      {!profile.isSample && comparison.sources.map(item => <p className="fine" key={item.source}>
        {item.source} · {item.requiredCount ? `${item.missingRequired.length} of ${item.requiredCount} detected required skills not confirmed` : 'No detected required skills'}
      </p>)}
    </section>}
    {observation.source === 'RemoteCategory' && <p className="fine">RemoteCategory Jobs API metadata · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Fields normalized and categorized.</p>}
    <div className="detail-section"><h3>Listing freshness</h3><Pill tone={freshness === 'recent' ? 'green' : 'amber'}>{freshnessNames[freshness]}</Pill>
      <p className="fine">{observation.source} · Last observed {observedDate(observation)}. A feed observation does not confirm the role is still open. Verify on the source site.</p></div>
    <div className="detail-section"><div className="section-heading"><h3>Skill breakdown</h3>
      {!profile.isSample && !!coverage.total && <span className="tiny-label">{coverage.matched.length}/{coverage.total} matched</span>}</div>
      {job.sourceMetadataIncomplete && <p className="notice">This source has link-only metadata in this snapshot. Skills from other sources are excluded.</p>}
      {profile.isSample ? <>
        <p className="fine">Set your profile to compare confirmed skills with this listing.</p>
        <div className="skill-picker compact">{job.skills?.map(s => <Pill key={s}>{s}</Pill>)}</div>
        <button className="text-button" onClick={onEdit}>Set your profile</button>
      </> : <>
      <div className="progress"><span style={{ width: Math.round(coverage.ratio * 100) + '%' }}/></div>
      <div className="skill-picker compact">{coverage.matched.map(s => <Pill key={s} tone="green"><Check size={12}/> {s}</Pill>)}{coverage.missing.map(s => <Pill key={s} tone="amber">{s}</Pill>)}</div>
      </>}
      {!coverage.total && <p className="muted">No recognized skills in this posting.</p>}
      <p className="fine">Based on the indexed {job.source} listing and any local corrections.</p>
    </div>
    <div className="detail-section"><h3>Requirement signals</h3>
      {job.skillEvidence ? <>
        {Object.entries(job.skillEvidence).filter(([, label]) => label !== 'mentioned').map(([skill, label]) =>
          <p className="fine" key={skill}><b>{skill}</b> · {label}{job.listingReview?.labels[skill] ? ' · my review' : ' · source cue'}</p>)}
        {!Object.values(job.skillEvidence).some(label => label !== 'mentioned') && <p className="fine">No clear requirement cues detected.</p>}
        <p className="fine">Source cues are heuristic. Your local corrections are marked as your review. Verify requirements on the original listing.</p>
      </> : <p className="fine">Requirement cues are unavailable for this indexed listing.</p>}
    </div>
    {!job.sourceMetadataIncomplete && <ListingSkillReview key={observation.id} job={job} onChange={onReview} onReset={onResetReview}/>}
    <div className="detail-section"><h3>Location evidence</h3><Pill tone={location === 'supported' ? 'green' : 'amber'}>{statusNames[location]}</Pill><p className="fine">Source says “{job.location}”. Work authorization and time zone still need review.</p></div>
    {!!job.changes?.length && <div className="detail-section"><h3>Posting changes</h3>{job.changes.map((change, i) => <p className="fine" key={i}>
      {new Date(change.detectedAt).toLocaleDateString()} · {[
        change.addedSkills.length ? 'Added ' + change.addedSkills.join(', ') : '',
        change.removedSkills.length ? 'Removed ' + change.removedSkills.join(', ') : '',
        change.locationChanged ? 'Location changed' : '', change.descriptionChanged ? 'Description changed' : '', change.titleChanged ? 'Title changed' : ''
      ].filter(Boolean).join(' · ')}
    </p>)}</div>}
    <div className="detail-section"><h3>About the role</h3><p className="fine">The index stores detected skills and location metadata. Open the original listing for the full description and requirements.</p></div>
    <div className="source-note">Selected source · <a href={safeUrl(observation.url)} target="_blank" rel="noreferrer">{observation.source} <ArrowUpRight size={12}/></a></div>
  </aside>;
}
function Discover({ profile, jobs, saved, toggleSave, selected, setSelected, setPage, startResume, startKit, loading, now, preset, onSaveSearch, onEdit, onReview, onResetReview }) {
  const [query, setQuery] = useState(preset?.query || '');
  const [locationFilter, setLocationFilter] = useState(preset?.country || 'all');
  const [source, setSource] = useState(preset?.source || 'all');
  const [detailChoice, setDetailChoice] = useState(null);
  const [field, setField] = useState(preset?.field || 'all');
  const [searchNotice, setSearchNotice] = useState('');
  useEffect(() => { setSearchNotice(''); }, [query, locationFilter, source, field]);
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [limit, setLimit] = useState(15);
  const [mobileDetail, setMobileDetail] = useState(!!preset?.openDetail);
  const detailRef = useRef(null);
  const resultsRef = useRef(null);
  useEffect(() => { if (mobileDetail) detailRef.current?.focus(); }, [mobileDetail]);
  const selectJob = id => {
    setSelected(id);
    if (window.matchMedia('(max-width: 640px)').matches) setMobileDetail(true);
  };
  const backToResults = () => {
    setMobileDetail(false);
    requestAnimationFrame(() => resultsRef.current?.querySelector('.job-row.selected')?.focus());
  };
  const criteria = { query, country: locationFilter === 'all' ? '' : locationFilter, source, field };
  const filtered = useMemo(() => rankSearchResults(jobs.filter(j => matchesSearch(j, criteria, now, includeUnverified)),
    source, profile, now),
  [jobs, query, locationFilter, source, field, includeUnverified, profile.country, profile.skills, profile.isSample, now]);
  const worldJobs = useMemo(() => jobs.filter(j => matchesSearch(j, { query, country: '', source, field }, now)),
    [jobs, query, source, field, now]);
  const recentCount = jobs.filter(j => postingFreshness(j, now) === 'recent').length;
  const [recoveryResult, setRecoveryResult] = useState(null);
  const recoveryScope = JSON.stringify([query, locationFilter, source, field, now, includeUnverified]);
  useEffect(() => {
    if (loading || filtered.length) return;
    const timer = setTimeout(() => setRecoveryResult({ jobs, scope: recoveryScope,
      rows: searchRecovery(jobs, { query, country: locationFilter === 'all' ? '' : locationFilter,
        source, field }, now, includeUnverified) }), 250);
    return () => clearTimeout(timer);
  }, [jobs, query, locationFilter, source, field, now, includeUnverified, loading, filtered.length, recoveryScope]);
  const recovery = !loading && !filtered.length && recoveryResult?.jobs === jobs &&
    recoveryResult.scope === recoveryScope ? recoveryResult.rows : [];
  const applyRecovery = changes => {
    for (const change of changes) {
      if (change.key === 'query') setQuery(change.value);
      if (change.key === 'country') setLocationFilter(change.value || 'all');
      if (change.key === 'source') setSource(change.value);
      if (change.key === 'field') setField(change.value);
      if (change.key === 'includeOlder') setIncludeUnverified(change.value);
    }
    setLimit(15);
  };
  const active = filtered.find(j => j.id === selected) || filtered[0];
  const detailSource = detailChoice?.jobId === active?.id && detailChoice?.filter === source &&
    sourceObservation(active, detailChoice.source) ? detailChoice.source : source;
  const resumeTarget = job => {
    const savedId = savedListingId(job, saved, detailSource);
    if (savedId && (detailSource === 'all' || saved[savedId]?.job.source === detailSource)) return savedId;
    return sourceObservation(job, detailSource)?.id || job.id;
  };
  const sources = [...new Set([...jobs.flatMap(j => [j.source, ...(j.alternates || []).map(a => a.source)]),
    ...(preset?.source && preset.source !== 'all' ? [preset.source] : [])])].sort();
  return <>
    <section className="explorer-intro">
      <div><h1>Explore remote jobs</h1><p>Search indexed roles, review skill evidence and plan your next application.</p></div>
      <div className="explorer-intro-actions">
        {profile.isSample && <button className="button primary" onClick={onEdit}>Set country and skills</button>}
        <button className="button secondary compare-link" onClick={() => setPage('decision')}>Compare apply and learn <ArrowRight size={16}/></button>
      </div>
    </section>
    <div className="index-summary" aria-label="Job index summary">
      <div><strong>{recentCount.toLocaleString()}</strong><span>Recently observed</span></div>
      <div><strong>{jobs.filter(j => postingFreshness(j, now) === 'recent' && locationStatus(j.location, profile.country) === 'supported').length.toLocaleString()}</strong><span>{profile.isSample ? 'Sample location' : 'Location supported'} · {profile.country}</span></div>
      <div><strong>{sources.length}</strong><span>Sources</span></div>
      <div><strong>{Object.keys(saved).length}</strong><span>Saved</span></div>
      {profile.isSample && <button className="text-button summary-profile" onClick={onEdit}>Using sample profile · Edit</button>}
    </div>
    <div className="view-tools"><span>Views</span>
    <VisualViews views={[['globe', 'Job globe · 3D']]} jobs={worldJobs} now={now}
      onCountry={country => { setLocationFilter(country); setLimit(15); }}/>
    <VisualViews views={[['terrain', 'Career terrain · 3D']]} jobs={filtered} now={now}
      onField={value => { setField(value); setLimit(15); }}/>
    </div>
    <div className={'explore-grid ' + (mobileDetail ? 'mobile-detail-open' : '')}><div className="results" ref={resultsRef}>
      <div className={'filters panel' + (mobileFilters ? ' filters-open' : '')}>
        <div className="search-controls"><div className="search-box"><Search size={18} aria-hidden="true"/><input aria-label="Search title, company or skill" aria-describedby="job-search-help" placeholder="e.g. Python developer" maxLength={160} value={query} onChange={e => { setQuery(e.target.value); setLimit(15); }}/></div>
          <button className="button secondary mobile-filter-toggle" aria-expanded={mobileFilters} aria-controls="explorer-filters" onClick={() => setMobileFilters(v => !v)}><Settings2 size={15}/> Filters</button></div>
        <p id="job-search-help" className="fine">All words match across title, company, field and indexed skills. Single-word skill names match whole words.</p>
        <div id="explorer-filters" className="filter-options"><div className="filter-line"><select aria-label="Location filter" value={locationFilter} onChange={e => { setLocationFilter(e.target.value); setLimit(15); }}><option value="all">All locations</option>{countries.map(country => <option key={country} value={country}>{country} supported</option>)}</select>
        <select aria-label="Source filter" value={source} onChange={e => { setSource(e.target.value); setLimit(15); }}><option value="all">All sources</option>{sources.map(s => <option key={s}>{s}</option>)}</select>
        <select aria-label="Field filter" value={field} onChange={e => { setField(e.target.value); setLimit(15); }}><option value="all">All fields</option>{JOB_FIELDS.map(f => <option key={f}>{f}</option>)}</select>
        </div>
        <div className="filter-actions"><label className="freshness-filter"><input type="checkbox" checked={includeUnverified} onChange={e => { setIncludeUnverified(e.target.checked); setLimit(15); }}/> Include older or unverified listings</label>
        <div className="search-save"><button className="text-button" disabled={loading} onClick={() => {
          const added = onSaveSearch(criteria, jobs.filter(j => matchesSearch(j, criteria, now)));
          setSearchNotice(added ? 'Search saved. New matches appear in Saved searches when the index updates.' : 'This search is already saved.');
        }}><Bell size={14}/> Save search</button><span role="status" className="fine">{searchNotice}</span></div></div>
        {(query || locationFilter !== 'all' || source !== 'all' || field !== 'all' || includeUnverified) && <button className="text-button" onClick={() => {
          setQuery(''); setLocationFilter('all'); setSource('all'); setField('all'); setIncludeUnverified(false); setLimit(15);
        }}>Clear filters</button>}
        <details className="external-boards">
          <summary>Explore startup job boards externally</summary>
          <p className="fine">These sites open separately. Their jobs are not included in your results or skill simulation. Sign-in may be required.</p>
          <div className="external-board-links">{EXTERNAL_STARTUP_BOARDS.map(board =>
            <a key={board.name} href={board.url} target="_blank" rel="noopener noreferrer">
              <span>{board.name} <ArrowUpRight size={14} aria-hidden="true"/></span>
              <small>{board.description} · Opens in new tab</small>
            </a>)}</div>
        </details></div>
      </div>
      <div className="results-heading"><h2>Job listings</h2><span className="result-count">{filtered.length.toLocaleString()} results</span></div>
      <div className="job-list panel">{filtered.slice(0, limit).map(job => <JobRow key={job.id} job={job} profile={profile} selected={active?.id === job.id} saved={!!savedListingId(job, saved, source)} now={now} source={source} onSelect={() => selectJob(job.id)}/>)}
      {!filtered.length && <div className="empty">
        <p role="status">{loading && !jobs.length ? 'Loading job index…' : jobs.length && !recentCount && !includeUnverified ? 'No recently observed jobs.' : 'No jobs match these filters.'}</p>
        {!!recovery.length && <div className="search-recovery" aria-label="Search suggestions">
          <p className="fine">These changes return results in the current index.</p>
          {recovery.map(row => <button className="button secondary" key={row.changes.map(c => c.key).join('|')}
            onClick={() => applyRecovery(row.changes)}>{row.label || row.changes.map(c => c.label).join(' + ')} · {row.count}</button>)}
          {recovery.some(row => row.changes.some(c => c.key === 'includeOlder')) &&
            <p className="fine">Older or unverified listings may no longer be open.</p>}
        </div>}
      </div>}</div>
      {filtered.length > limit && <button className="button secondary more" onClick={() => setLimit(limit + 15)}>Load more jobs <ChevronDown size={15}/></button>}
    </div>
    <Detail key={active?.id || 'empty'} job={active} profile={profile} saved={!!savedListingId(active, saved, detailSource)} now={now} source={detailSource} onSource={value => setDetailChoice({ jobId:active.id, filter:source, source:value })} onEdit={onEdit} detailRef={detailRef} onBack={backToResults} onReview={(skill, label) => active && onReview(sourceObservation(active, detailSource)?.id || active.id, skill, label)} onResetReview={() => active && onResetReview(sourceObservation(active, detailSource)?.id || active.id)} onSave={() => active && toggleSave(savedListingId(active, saved, detailSource) ? { id: savedListingId(active, saved, detailSource) } : listingForSource(active, detailSource))} onResume={() => active && startResume(resumeTarget(active))} onKit={() => active && startKit(listingForSource(active, detailSource), detailSource)}/>
    </div>
  </>;
}
function DecisionJobs({ title, description, jobs, skills, profile, now, onEdit, basis, saved, onSave, onResume, empty }) {
  const [limit, setLimit] = useState(5);
  return <section className="panel content-panel decision-list">
    <h2>{title} <span className="decision-count">{jobs.length}</span></h2>
    <p className="muted">{description}</p>
    {!jobs.length && <p className="empty">{empty}</p>}
    {jobs.slice(0, limit).map(job => {
      const savedId = savedListingId(job, saved);
      const required = simulationSkills(job, basis);
      const missing = required.filter(skill => !skills.includes(skill));
      return <article className="decision-job" key={job.id}>
        <div className="mini-job"><CompanyMark name={job.company}/><div className="grow">
          <b>{job.title}</b><span>{job.company} · {job.location}</span>
        </div></div>
        <p className="fine">{basis === 'required' ? 'Detected required cues' : 'Detected mentions'} · {required.join(', ')}</p>
        {!!missing.length && <p className="fine">Missing from profile · {missing.join(', ')}</p>}
        <p className="fine">{job.source} · Observed {observedDate(job)}</p>
        <OpportunityReview job={job} profile={profile} now={now} onEdit={onEdit} compact/>
        <div className="decision-actions">
          <a className="button secondary" href={safeUrl(job.url)} target="_blank" rel="noreferrer">Source <ArrowUpRight size={14}/></a>
          <button className="button secondary" onClick={() => onResume(savedId || job.id)}>Tailor resume</button>
          <button className="button secondary" disabled={!!savedId} onClick={() => onSave(job)}>{savedId ? 'Saved' : 'Save'}</button>
        </div>
      </article>;
    })}
    {jobs.length > limit && <button className="button secondary more" onClick={() => setLimit(n => n + 5)}>Show more</button>}
  </section>;
}

function Decision({ profile, setProfile, jobs, saved, now, settings, setSettings, replay, setReplay, scenarios, setScenarios, adopted, setAdopted, loading, loadError, onSave, onResume, onEdit, onExplore }) {
  const { field, query, budget, costs, basis, goal } = settings;
  const update = (key, value) => setSettings(old => ({ ...old, [key]: typeof value === 'function' ? value(old[key]) : value }));
  const setField = value => update('field', value);
  const setQuery = value => update('query', value.slice(0, 120));
  const setBudget = value => update('budget', value);
  const setCosts = value => update('costs', value);
  const [notice, setNotice] = useState('');
  const [exportNotice, setExportNotice] = useState('');
  const scope = JSON.stringify([field, query, budget, costs, basis, goal, profile.country, profile.skills]);
  const baseScope = JSON.stringify([field, query, basis, goal, profile.country, profile.skills]);
  const dataKey = useMemo(() => planningDataKey(jobs, now), [jobs, now]);
  const [extraSkills, setExtraSkills] = useState([]);
  useEffect(() => { setExtraSkills([]); }, [baseScope, dataKey]);
  useEffect(() => { setNotice(''); }, [scope, dataKey]);
  useEffect(() => {
    if (adopted && (adopted.scope !== scope || adopted.dataKey !== dataKey)) setAdopted(null);
  }, [scope, dataKey, adopted, setAdopted]);
  const activeSkills = adopted?.scope === scope && adopted.dataKey === dataKey ? adopted.skills : undefined;
  const result = useMemo(() => buildDecision(jobs, profile, { field, query, budget, costs, basis, goal, now, selectedSkills: activeSkills }),
    [jobs, profile, field, query, budget, costs, basis, goal, now, activeSkills]);
  const editedSkills = result.missingSkills.filter(skill => Object.hasOwn(costs, skill));
  const editableCandidates = [...result.candidates, ...[...new Set([...extraSkills, ...(activeSkills || []), ...editedSkills])]
    .filter(skill => !result.candidates.some(c => c.skill === skill)).map(skill => ({ skill }))];
  const scopeKey = field + '|' + query + '|' + budget + '|' + result.selected.join(',');
  const downloadBrief = () => {
    try {
      const content = decisionBrief(result, profile, settings, now);
      const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'job-match-lab-decision-' + new Date(now).toISOString().slice(0, 10) + '.md';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportNotice('Decision brief downloaded locally.');
    } catch {
      setExportNotice('The brief could not be downloaded. Check browser download settings.');
    }
  };
  const save = job => { onSave(job); setNotice(job.title + ' saved to Applications.'); };
  const jumpTo = id => {
    const heading = document.getElementById(id);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  };
  if (!jobs.length && (loading || loadError)) return <div className="subpage">
    <h1>Apply now or learn first</h1><p role="status">{loading ? 'Loading job index…' : 'Job index unavailable. Retry using the message above.'}</p>
  </div>;
  return <div className="subpage decision-page">
    <div className="page-intro"><div className="eyebrow">CAREER DECISIONS</div><h1>Apply now or learn first</h1>
      <p>Compare your current skills with recent remote listings and plan your learning time.</p></div>
    <section className="decision-summary" aria-label="Current plan summary">
      <p className="fine">{profile.isSample ? 'Sample profile' : 'Your profile'} · {profile.country || 'Country unset'} · {field === 'all' ? 'All fields' : field}{query ? ' · ' + query : ''} · {budget || 0}h budget</p>
      <div className="decision-stats" aria-live="polite">
        <div className="decision-stat"><strong>{result.apply.length}</strong><span>{basis === 'required' ? 'Listings covered now' : 'Listings with mentions covered'}</span></div>
        <div className="decision-stat"><strong>+{result.newly.length}</strong><span>Additional listings with plan</span></div>
        <div className="decision-stat"><strong>{result.hours}h</strong><span>Estimated learning time</span></div>
      </div>
      {profile.isSample && <p className="fine">Illustrative results. Edit your profile to compare your own skills.</p>}
    </section>
    <DecisionReplay result={result} profile={profile} settings={settings} now={now} snapshot={replay}
      ready={!loading && !loadError && jobs.length > 0} onSave={setReplay} onClear={() => setReplay(null)} onApply={skills => {
        const trial = buildDecision(jobs, profile, { field, query, budget, costs, basis, goal, now, selectedSkills:skills });
        if (!trial.customPlan) return false;
        setExtraSkills(skills); setAdopted({ scope, dataKey, skills }); return true;
      }}/>
    <section className="panel content-panel decision-controls" aria-label="Decision settings">
      <div className="section-heading"><h2>Your scope</h2><div className="decision-actions">
        <button className="button secondary" onClick={() => { setAdopted(null); setSettings(decisionSettings()); setNotice(''); }}>Reset plan</button>
        <button className="button secondary" onClick={onEdit}>Edit profile</button>
      </div></div>
      {profile.isSample && <p className="notice">You are viewing a sample profile. Edit and confirm your own skills for useful results.</p>}
      <div className="decision-filters">
        <label className="field-label">Job field<select value={field} onChange={e => setField(e.target.value)}>
          <option value="all">All fields</option>{JOB_FIELDS.map(f => <option key={f}>{f}</option>)}</select></label>
        <label className="field-label">Role title<input value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. Data Analyst"/></label>
        <label className="field-label">Learning hours<input type="number" min="0" max="1000" value={budget} onChange={e => setBudget(e.target.value === '' ? '' : Math.max(0, Math.min(1000, Number(e.target.value))))} onBlur={() => setBudget(budget === '' ? 0 : budget)}/></label>
        <label className="field-label">Coverage basis<select value={basis} onChange={e => update('basis', e.target.value)}>
          <option value="required">Required cues + reviews</option><option value="mentions">All mentions + reviews</option></select></label>
        <label className="field-label">Planning goal<select value={goal} onChange={e => update('goal', e.target.value)}>
          <option value="coverage">Most additional listings</option>
          <option value="resilient">Source-loss resilience</option></select></label>
      </div>
      <p className="fine">Country: {profile.country || 'Unset'} · {profile.skills.length} {profile.isSample ? 'example' : 'confirmed'} skills · Only recently observed listings are compared.</p>
      <div className="decision-actions">
        <button className="button secondary" onClick={() => jumpTo('scenario-title')}>Jump to scenarios</button>
        <button className="button secondary" onClick={() => jumpTo('skill-evidence-title')}>Jump to skill evidence</button>
      </div>
      {field === 'all' && !query && <p className="fine">Choose a field or role title for a focused plan. All fields can mix unrelated careers.</p>}
      {basis === 'mentions' && <p className="notice">Mentions can be optional. Review each original listing before making a decision.</p>}
      {goal === 'resilient' && <p className="fine">Favor coverage that remains after removing the largest primary provider.</p>}
    </section>
    <section className="panel content-panel" aria-label="Download decision brief">
      <div className="section-heading"><h2>Take your plan offline</h2>
        <button className="button secondary" disabled={!result.apply.length && !result.newly.length} onClick={downloadBrief}>Download decision brief</button></div>
      <p className="fine">Downloads a Markdown file with your country, confirmed skills, hypothetical plan and source links. Your name, resume and experience bullets are excluded.</p>
      <p className="fine" role="status">{exportNotice}</p>
    </section>
    <PlanEvidence jobs={result.newly} profile={profile} selected={result.selected} basis={basis}/>
    <ListingReviewImpact jobs={jobs} profile={profile} settings={settings} selected={result.selected} now={now}/>
    <section className="panel content-panel">
      <h2>Learning plan</h2>
      <p className="muted">{result.customPlan
        ? 'Your selected alternative plan is active for this scope during this session. Adjusting the scope or estimates resets it.'
        : 'The standard planner checks every combination of up to 16 frequent missing skills.'} Adjust the estimated hours to match your situation.</p>
      {result.customPlan && <button className="button secondary" onClick={() => { setAdopted(null); setNotice('Standard plan restored.'); }}>Restore standard plan</button>}
      <p className="fine">Skills without an edited estimate use 20 hours, including skills outside the candidate pool.</p>
      <p className="fine">{result.optimality.coverageProven
        ? 'Maximum detected coverage is proven across affordable skill combinations.'
        : `This plan covers ${result.newly.length} additional listings. The maximum possible is at most ${result.optimality.upperBound}.`}</p>
      {goal === 'resilient' && result.sourceSensitivity.goal !== 'resilient' &&
        <p className="notice">Source resilience needs at least two known providers and no unknown providers in the skill gaps. This plan uses the coverage goal.</p>}
      <div className="plan-explanation">
        <h3>Source sensitivity</h3>
        {result.sourceSensitivity.assessable ? <>
          <p>After removing the largest contributing provider, <b>{result.sourceSensitivity.remainingWithoutLargest}</b> of {result.newly.length} additional listings remain.</p>
          <details><summary>Inspect provider counts</summary><ul>{result.sourceSensitivity.sources.map(row =>
            <li key={row.source}>{row.source} · {row.covered} covered of {row.gaps} listings with gaps</li>)}</ul></details>
        </> : <p className="fine">Sensitivity cannot be assessed with fewer than two known providers or with unknown provider data.</p>}
        <p className="fine">Counts use the primary provider for each listing. Providers may share listings. This measures sensitivity in the current index.</p>
      </div>
      <ProviderContinuity jobs={result.newly} profile={profile} selected={result.selected} basis={basis} now={now} field={field} query={query}/>
      {!!result.candidates.length && <ObservedResilience jobs={jobs} profile={profile} settings={settings} now={now}
        candidates={result.candidates} selected={result.selected} revisionKey={scope + '|' + dataKey + '|' + result.selected.join('|')}
        onUse={skills => { setExtraSkills(skills); setAdopted({ scope, dataKey, skills }); setNotice('Observed continuity plan selected.'); }}/>} 
      <EmployerConcentration jobs={result.newly} comparisons={result.strategyComparisons}/>
      {!!editableCandidates.length && <div className="cost-grid">{editableCandidates.map(candidate =>
        <label key={candidate.skill}>{candidate.skill}<span><input aria-label={candidate.skill + ' learning hours'} type="number" min="1" max="1000"
          value={costs[candidate.skill] ?? 20} onChange={e => setCosts(old => ({ ...old, [candidate.skill]: e.target.value === '' ? '' : Math.max(1, Math.min(1000, Number(e.target.value))) }))}
          onBlur={() => setCosts(old => ({ ...old, [candidate.skill]: old[candidate.skill] === '' ? 20 : old[candidate.skill] }))}/></span></label>)}</div>}
      {result.selected.length ? <div className="plan-explanation"><h3>Recommended combination</h3>
        <ul>{result.contributions.map(c => <li key={c.skill}><b>{c.skill}</b> · {c.postingsLost} additional postings depend on it in this plan</li>)}</ul>
        <p className="fine">Counts can overlap across skills. Hours are your estimates.</p></div>
        : <p className="fine">{result.candidates.length ? 'No combination in the selected pool adds coverage within this budget.' : 'No missing skills detected in the comparable listings.'}</p>}
      {!result.customPlan && !!result.candidates.length && <SkillPlanStability jobs={jobs} profile={profile} settings={settings} now={now}
        candidates={result.candidates} selected={result.selected}
        onApply={(skill, hours) => setCosts(old => ({ ...old, [skill]: hours }))}/>}
      {!!result.candidates.length && <EstimateRisk key={scope} jobs={jobs} profile={profile} settings={settings} now={now}
        selectedSkills={activeSkills} onBounds={upperCosts => {
          setAdopted(null); update('upperCosts', upperCosts); setNotice('Upper estimates saved.');
        }} onUse={skills => {
          setExtraSkills(skills); setAdopted({ scope, dataKey, skills }); setNotice('Upper-estimate plan selected.');
        }}/>}
      {!!result.counts.comparable && <details className="plan-explanation">
        <summary>Compare planning strategies</summary>
        <p className="fine">Each strategy uses the same scope, budget and skill-hour estimates. Counts show additional listings with detected cues covered.</p>
        <p><b>Combination planner</b> · {result.newly.length} additional listings · {result.hours}h</p>
        {Object.entries(result.strategyComparisons).map(([key, comparison]) => <div key={key}>
          <h4>{key === 'frequency' ? 'Frequency first' : 'Cheapest first'}</h4>
          <p>{comparison.covered} additional listings · {comparison.hours}h</p>
          {comparison.remainingWithoutLargest !== null && <p className="fine">{comparison.remainingWithoutLargest} remain after removing the largest provider.</p>}
          <p className="fine">Skills · {comparison.skills.join(', ') || 'None'}</p>
          <p className="fine">Planner only · {comparison.plannerOnly.length} · Strategy only · {comparison.baselineOnly.length}</p>
          <button className="button secondary" disabled={!comparison.covered ||
            [...comparison.skills].sort().join('|') === [...result.selected].sort().join('|')}
            onClick={() => {
              setExtraSkills(comparison.skills); setAdopted({ scope, dataKey, skills:comparison.skills });
              setNotice((key === 'frequency' ? 'Frequency-first' : 'Cheapest-first') + ' plan selected for this session.');
            }}>Use {key === 'frequency' ? 'frequency-first' : 'cheapest-first'} plan</button>
          {[['Planner only', comparison.plannerOnly], ['Strategy only', comparison.baselineOnly]].map(([label, rows]) =>
            rows.length > 0 && <ul key={label}>{rows.slice(0, 3).map(job => <li key={job.id}>
              {label} · <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company} ↗</a> · {job.source}
            </li>)}</ul>)}
        </div>)}
        <p className="fine">The standard planner searches up to 16 candidates. You can use either strategy for this session. Compare source coverage before choosing, especially when the planning goal is source resilience.</p>
      </details>}
      {result.nextStep && <div className="plan-explanation">
        <h3>Cheapest next step</h3>
        <p>Keep your plan and add <b>{result.nextStep.skills.join(' + ')}</b> to cover the detected {basis === 'required' ? 'requirements' : 'mentions'} for another posting.</p>
        <p className="fine">{Number(result.nextStep.cost.toFixed(10))} estimated hours of learning · {result.nextStep.extra
          ? Number(result.nextStep.extra.toFixed(10)) + ' hours beyond your budget'
          : 'Fits within your remaining budget'}{result.nextStep.exceedsBudgetLimit && ' · Exceeds the 1,000-hour planner limit'}{result.nextStep.outsidePool && ' · Includes skills outside the planner’s top 16'}</p>
        {result.nextStep.impact && <p className="fine">This addition covers {result.nextStep.impact.additional} more {result.nextStep.impact.additional === 1 ? 'listing' : 'listings'}. After removing the largest provider, {result.nextStep.impact.remainingWithoutLargest} listings remain covered ({result.nextStep.impact.resilienceChange >= 0 ? '+' : ''}{result.nextStep.impact.resilienceChange} compared with this plan).</p>}
        <a href={safeUrl(result.nextStep.job.url)} target="_blank" rel="noreferrer">{result.nextStep.job.title} · {result.nextStep.job.company} ↗</a>
        <p className="fine">Hypothetical only. This checks every comparable listing while keeping the current skill plan fixed.</p>
      </div>}
    </section>
    <RefinedPlan key={scope} jobs={jobs} profile={profile} settings={settings} now={now} dataKey={dataKey}
      active={result.customPlan ? result.selected : null} onUse={skills => {
        setExtraSkills(skills); setAdopted({ scope, dataKey, skills }); setNotice('Broader-search plan selected.');
      }}/>
    <BudgetFrontier jobs={jobs} profile={profile} settings={settings} now={now}/>
    <div className="notice"><p>Of {result.counts.recent} recent listings in scope, {result.counts.restricted} have restricted location text, {result.counts.unknown} have unclear location text and {result.counts.noCues} location-supported listings lack {basis === 'required' ? 'detected required cues' : 'detected skill mentions'}. {result.counts.comparable} can be compared.</p>
      {basis === 'required' && result.counts.noCues > 0 && <button className="text-button" onClick={() => update('basis', 'mentions')}>Compare all detected mentions</button>}
      <p>Verify experience, credentials, work authorization and the original listing before applying.</p></div>
    <p role="status" className="fine">{notice}</p>
    <div className="decision-columns" key={scopeKey}>
      <DecisionJobs title={basis === 'required' ? 'Apply now' : 'Review now'} description={profile.isSample ? 'These listings match the example profile. Set your own profile before using this advice.' : basis === 'required' ? 'Your confirmed skills cover all detected required cues.' : 'Your profile covers the detected mentions. Some may be optional.'} jobs={result.apply} skills={profile.skills} profile={profile} now={now} onEdit={onEdit} basis={basis} saved={saved} onSave={save} onResume={onResume}
        empty={basis === 'required' ? 'No listings with all detected required cues covered in this scope.' : 'No listings with all detected mentions covered in this scope.'}/>
      <DecisionJobs title="Learn first" description="These postings gain coverage if you learn the selected skills." jobs={result.newly} skills={profile.skills} profile={profile} now={now} onEdit={onEdit} basis={basis} saved={saved} onSave={save} onResume={onResume}
        empty="No additional postings are covered by the current plan."/>
    </div>
    <button className="button secondary more" onClick={onExplore}>Browse all listings <ArrowRight size={15}/></button>
    <p className="fine">Coverage uses detected cues, which may be incomplete. This comparison does not predict hiring outcomes.</p>
    <OpportunityScenarios jobs={jobs} profile={profile} now={now} settings={settings} store={scenarios} setStore={setScenarios}/>
    <SkillEvidence profile={profile} setProfile={setProfile} onEdit={onEdit}/>
  </div>;
}

function Simulator({ profile, jobs, now, initialScenario, onAts, onPractice }) {
  const initialSkills = initialScenario?.skills || EMPTY_SKILLS;
  const [added, setAdded] = useState(() => initialSkills.filter(skill => SKILLS.includes(skill) && !profile.skills.includes(skill)));
  const [mode, setMode] = useState(initialScenario?.mode || 'required');
  const [field, setField] = useState(initialScenario?.field || 'all');
  const [budget, setBudget] = useState(initialScenario?.budget ?? 40);
  const [costs, setCosts] = useState(initialScenario?.costs || {});
  const [plan, setPlan] = useState(null);
  const [comparisons, setComparisons] = useState(null);
  const clearPlan = () => { setPlan(null); setComparisons(null); };
  const recentJobs = useMemo(() => jobs.filter(job => postingFreshness(job, now) === 'recent' &&
    (field === 'all' || jobField(job) === field)), [jobs, now, field]);
  const sampleKey = useMemo(() => planningDataKey(recentJobs, now), [recentJobs, now]);
  const profileKey = JSON.stringify([profile.country, profile.skills]);
  const initialSkillKey = JSON.stringify(initialSkills);
  useEffect(() => {
    setPlan(null); setComparisons(null);
    setAdded(current => current.filter(skill => !profile.skills.includes(skill)));
  }, [profileKey, sampleKey]);
  useEffect(() => {
    setPlan(null); setComparisons(null);
    setAdded(initialSkills.filter(skill => SKILLS.includes(skill) && !profile.skills.includes(skill)));
  }, [initialSkillKey]);
  const candidates = useMemo(() => candidateSkills(recentJobs, profile.skills, profile.country, 8, mode), [recentJobs, profile, mode]);
  const result = useMemo(() => simulate(recentJobs, profile.skills, added, profile.country, mode), [recentJobs, profile, added, mode]);
  const actions = useMemo(() => skillGapAction(recentJobs, profile.skills, added, profile.country, mode), [recentJobs, profile, added, mode]);
  const toggle = skill => { setAdded(a => a.includes(skill) ? a.filter(x => x !== skill) : [...a, skill]); clearPlan(); };
  const max = Math.max(result.after.length, result.before.length, 1);
  return <div className="subpage">
    <div className="page-intro"><div className="eyebrow">WHAT-IF WORKSPACE</div><h1>Skill simulator</h1><p>See how adding skills changes coverage across location-supported postings.</p></div>
    {!!initialScenario?.suggestedSkills?.length && <p className="notice">Practice suggested {initialScenario.suggestedSkills.join(', ')} for this scenario. Skills remain hypothetical until you confirm your own profile.</p>}
    <VisualViews views={[['galaxy', 'Skill galaxy · 3D']]} jobs={recentJobs} now={now}
      profile={profile} added={added} mode={mode} onSkill={toggle}/>
    <div className="sim-grid"><section className="panel content-panel"><div className="section-heading"><h2>Explore a scenario</h2><FlaskConical size={19}/></div>
      <p className="muted">Your confirmed skills stay unchanged. Select skills you might learn.</p>
      <label className="field-label">Job field<select value={field} onChange={e => { setField(e.target.value); setAdded([]); clearPlan(); }}><option value="all">All fields</option>{JOB_FIELDS.map(f => <option key={f}>{f}</option>)}</select></label>
      <label className="field-label">Coverage basis<select value={mode} onChange={e => { setMode(e.target.value); clearPlan(); }}>
        <option value="required">Explicit requirement cues</option>
        <option value="mentions">All detected skill mentions</option>
      </select></label>
      <p className="fine">{mode === 'required' ? 'Uses only skills with a detected required cue. Postings without such cues are excluded.' : 'Includes preferred and unclear mentions, which may be optional.'}</p>
      <label className="field-label">Current profile</label><div className="skill-picker compact">{profile.skills.map(s => <Pill key={s} tone="green"><Check size={12}/> {s}</Pill>)}</div>
      <label className="field-label">Hypothetical skills</label><div className="skill-picker">{SKILLS.filter(s => !profile.skills.includes(s)).map(s => <button key={s} aria-pressed={added.includes(s)} className={'skill-chip ' + (added.includes(s) ? 'active' : '')} onClick={() => toggle(s)}>{added.includes(s) ? '✓ ' : '+ '}{s}</button>)}</div>
      <button className="button secondary reset" onClick={() => { setAdded([]); clearPlan(); }}>Reset scenario</button>
    </section>
    <section className="panel content-panel"><div className="eyebrow">SCENARIO RESULTS</div><h2>Coverage impact</h2>
      <div className="impact" aria-live="polite"><strong>+{result.unlocked.length}</strong><span>additional postings with all {mode === 'required' ? 'detected required skills' : 'detected mentions'} covered</span></div>
      <div className="bar-label"><span>Current profile</span><b>{result.before.length}</b></div><div className="progress"><span style={{ width: result.before.length / max * 100 + '%' }}/></div>
      <div className="bar-label"><span>With scenario</span><b>{result.after.length}</b></div><div className="progress teal-bar"><span style={{ width: result.after.length / max * 100 + '%' }}/></div>
      <p className="fine">Based on {result.eligibleCount} recently observed postings with {mode === 'required' ? 'required cues' : 'skill mentions'} and explicit location support for {profile.country}. {mode === 'required' && `${result.excludedNoSignals} location-supported postings with mentions but no required cues were excluded. `}Cues can be incomplete. This is not a hiring prediction.</p>
    </section></div>
    <section className="panel content-panel unlocked">
      <div className="eyebrow">LEARNING BUDGET</div><h2>Find a skill combination</h2>
      <p className="muted">Set your available hours and adjust the estimated learning time for each candidate skill. This simulator checks combinations of up to eight frequent missing skills. The Apply or learn dashboard supports up to 16.</p>
      <label className="field-label budget-input">Available hours<input type="number" min="0" max="1000" value={budget} onChange={e => { setBudget(Math.max(0, Math.min(1000, Number(e.target.value)))); clearPlan(); }}/></label>
      <div className="cost-grid">{candidates.map(skill => <label key={skill}>{skill}<span><input type="number" min="1" max="1000" value={costs[skill] ?? 20} onChange={e => { setCosts(old => ({ ...old, [skill]: Math.max(1, Math.min(1000, Number(e.target.value))) })); clearPlan(); }}/></span></label>)}</div>
      <button className="button primary reset" disabled={!candidates.length} onClick={() => {
        const alternatives = compareLearningBudgets(recentJobs, profile.skills, profile.country, budget, costs, candidates, mode);
        const recommendation = alternatives.find(option => option.hoursAvailable === budget);
        setComparisons(alternatives); setPlan(recommendation); setAdded(recommendation.skills);
      }}>Find best combination <ArrowRight size={15}/></button>
      {plan && <p className="fine" role="status">{plan.skills.length ? plan.skills.join(' + ') + ' · ' + plan.hours + ' estimated hours · ' + plan.unlocked + ' additional postings' : 'No combination of the tested skills improves coverage within this budget.'}</p>}
      {comparisons && <div className="budget-comparison">
        <h3>Compare learning budgets</h3>
        <p className="fine">Each plan uses the same candidate skills and current posting sample. Select a plan to inspect its postings below.</p>
        <div className="budget-options">{comparisons.map(option => <div className="budget-option" key={option.hoursAvailable}>
          <b>{option.hoursAvailable} hours available</b>
          <span>+{option.unlocked} postings · {option.hours} estimated hours</span>
          <span>{option.skills.join(' + ') || 'No improving combination'}</span>
          <button className="button secondary" aria-pressed={plan?.hoursAvailable === option.hoursAvailable} onClick={() => {
            setPlan(option); setAdded(option.skills);
          }}>Preview {option.hoursAvailable}-hour plan</button>
        </div>)}</div>
        {plan?.contributions.length > 0 && <div className="plan-explanation">
          <h3>Why these skills?</h3>
          <p className="fine">Each count shows how many newly covered postings would be lost if that skill were removed from this plan. Counts can overlap.</p>
          <ul>{plan.contributions.map(({ skill, postingsLost }) => <li key={skill}>{skill} · {postingsLost} postings depend on it</li>)}</ul>
        </div>}
      </div>}
    </section>
    <SkillGapActions action={actions} skills={added} onPreview={toggle}
      onPractice={taskId => onPractice(taskId, { skills:added, mode, field, budget, costs })}/>
    <section className="panel content-panel unlocked"><h2>Newly covered postings</h2>
      {result.unlocked.length ? result.unlocked.map(j => <div className="mini-job" key={j.id}><CompanyMark name={j.company}/><div className="grow"><b>{j.title}</b><span>{j.company} · {j.location}</span><span>Compared skills: {simulationSkills(j, mode).join(', ')}</span></div><button className="button secondary" onClick={() => onAts(j.id)}>Review in ATS</button><a href={safeUrl(j.url)} target="_blank" rel="noreferrer" aria-label={'Open ' + j.title}><ArrowUpRight size={17}/></a></div>) : <p className="muted">{added.length ? 'No additional postings are covered in this scenario.' : 'Select hypothetical skills to see newly covered postings.'}</p>}
    </section>
  </div>;
}
function Applications({ saved, jobs, update, updateEntry, remove, onOpen, onKit, now, indexAvailable, profile, versions, listingSignals, storageProblem }) {
  const entries = Object.entries(saved);
  const byId = useMemo(() => new Map(jobs.map(job => [job.id, job])), [jobs]);
  const listingReviews = useMemo(() => new Map(Object.entries(saved).map(([id, entry]) =>
    [id, reviewApplicationListing(entry, byId, now, indexAvailable)])), [saved, byId, now, indexAvailable]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [dueOnly, setDueOnly] = useState(false);
  const [changedOnly, setChangedOnly] = useState(false);
  const [listingNotice, setListingNotice] = useState('');
  const [queueTarget, setQueueTarget] = useState(null);
  const [allActions, setAllActions] = useState(false);
  const statuses = APPLICATION_STATUSES;
  const today = localDay(now);
  const due = entry => ['today', 'overdue'].includes(followUpState(entry, today));
  const dueCount = entries.filter(([, entry]) => due(entry)).length;
  const changedCount = entries.filter(([id]) => listingReviews.get(id)?.state === 'changed').length;
  const actions = applicationQueue(saved, listingReviews, today);
  useEffect(() => {
    if (!queueTarget) return;
    const entry = document.getElementById('application-entry-' + queueTarget.id);
    if (!entry) return;
    const details = entry.querySelector('[data-queue-section="' + queueTarget.kind + '"]');
    if (details) details.open = true;
    const target = details?.querySelector('summary') || entry.querySelector('[data-queue-kit]') || entry;
    target.focus({ preventScroll:true });
    target.scrollIntoView({ block:'nearest' });
  }, [queueTarget]);
  const openAction = action => {
    if (action.kind === 'prepare') { onKit(saved[action.id].job); return; }
    setStatusFilter('All'); setQuery(''); setDueOnly(false); setChangedOnly(false);
    setQueueTarget({ id:action.id, kind:action.kind });
  };
  const visible = entries.filter(([id, entry]) => {
    const job = entry.job;
    return job && (!dueOnly || due(entry)) && (!changedOnly || listingReviews.get(id)?.state === 'changed') &&
      (statusFilter === 'All' || entry.status === statusFilter) &&
      (job.title + ' ' + job.company).toLowerCase().includes(query.trim().toLowerCase());
  });
  const visibleIds = new Set(visible.map(([id]) => id));
  return <div className="subpage"><div className="page-intro"><div className="eyebrow">YOUR PIPELINE</div><h1>Applications</h1><p>Track saved roles and the next step for each application.</p></div>
    <VisualViews views={[['board', 'Application board · 3D']]} saved={saved} today={today}
      onStatus={status => { setStatusFilter(status); setDueOnly(false); }}/>
    <div className="pipeline-stats">{statuses.map(status => <button className="pipeline-stat" key={status}
      aria-pressed={statusFilter === status} onClick={() => setStatusFilter(old => old === status ? 'All' : status)}>
      <strong>{entries.filter(([, entry]) => entry.status === status).length}</strong><span>{status}</span></button>)}</div>
    {!!actions.length && <section className="panel content-panel action-queue" aria-labelledby="action-queue-title">
      <h2 id="action-queue-title">Next actions</h2>
      <p className="fine">One action per open application. Due follow-ups come first, then changed listings and preparation. This is a scheduling order.</p>
      {(allActions ? actions : actions.slice(0, 5)).map(action => <div className="queue-row" key={action.id}>
        <div className="grow"><b>{action.label} · {action.title}</b><span>{action.company} · {action.detail}{action.date ? ' · ' + action.date : ''}</span></div>
        <button className="button secondary" onClick={() => openAction(action)} aria-label={'Open ' + action.label + ' for ' + action.title + ' at ' + action.company}>Open</button>
      </div>)}
      {actions.length > 5 && <button className="text-button" onClick={() => setAllActions(old => !old)}>{allActions ? 'Show fewer actions' : 'Show all ' + actions.length + ' actions'}</button>}
    </section>}
    <section className="panel content-panel">
      <button className="button secondary due-filter" aria-pressed={dueOnly} onClick={() => setDueOnly(old => !old)}>
        Follow-ups due · {dueCount}</button>
      <button className="button secondary due-filter" aria-pressed={changedOnly} onClick={() => setChangedOnly(old => !old)}>
        Listing changes · {changedCount}</button>
      <p className="fine" role="status">{listingNotice}</p>
      <div className="pipeline-filters"><label className="field-label">Search applications<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Role or company"/></label>
        <label className="field-label">Application status<select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option>All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label></div>
      {!entries.length && <div className="empty">Save a job from the explorer to start tracking it here.</div>}
      {!!entries.length && !visible.length && <p className="muted">No applications match these filters.</p>}
    {entries.map(([id, entry]) => {
      const job = entry.job;
      if (!job) return null;
      return <div className="application-entry" hidden={!visibleIds.has(id)} id={'application-entry-' + id} tabIndex={-1} key={id}><div className="mini-job"><CompanyMark name={job.company}/><div className="grow"><b>{job.title}</b><span>{job.company}</span>
      {due(entry) && <span>Follow-up {followUpState(entry, today) === 'today' ? 'due today' : 'overdue'}</span>}</div>
      <select aria-label={'Status for ' + job.title} value={entry.status} onChange={e => update(id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select>
      <button className="icon-button" onClick={() => onOpen(id)} aria-label={'Open resume studio for ' + job.title}><FileText size={16}/></button><button data-queue-kit className="icon-button" onClick={() => onKit(entry.job || job)} aria-label={'Open application kit for ' + job.title}><ClipboardList size={16}/></button><button className="icon-button" onClick={() => remove(id)} aria-label={'Remove application for ' + job.title}><X size={16}/></button></div>
      <details className="activity-details" data-queue-section="followup"><summary>Activity and follow-up</summary>
        <ApplicationActivity entry={entry} today={today} storageProblem={storageProblem} onUpdate={fn => updateEntry(id, fn)}/>
      </details>
      <ApplicationListingReview entry={entry} review={listingReviews.get(id)}
        onAdopt={() => {
          updateEntry(id, old => adoptApplicationListing(old, byId, now, indexAvailable, listingSignals));
          setListingNotice('Reviewed listing snapshot saved.');
        }}/>
      <SubmissionReceipts entry={entry} profile={profile} versions={versions} storageProblem={storageProblem} onUpdate={fn => updateEntry(id, fn)}/>
      </div>;
    })}</section></div>;
}
function SavedSearches({ searches, jobs, now, loading, onOpen, onSeen, onRemove, onBrowse }) {
  return <div className="subpage kit-page"><div className="page-intro"><div className="eyebrow">JOB ALERTS</div>
    <h1>Saved searches</h1><p>Review new matches from the latest index when you visit this workspace.</p></div>
    <p className="notice">These alerts appear here after the index refreshes. Email and background notifications are not enabled.</p>
    {!searches.length && <section className="panel content-panel"><p>Save a search from the job explorer to monitor its filters.</p>
      <button className="button primary" onClick={onBrowse}>Browse jobs</button></section>}
    {searches.map(search => {
      const matches = newSearchMatches(search, jobs, now);
      return <section className="panel content-panel search-card" key={search.id}>
        <div className="section-heading"><h2>{search.criteria.query || 'All jobs'}</h2><Pill tone="purple">{matches.length} new</Pill></div>
        <p className="fine">{search.criteria.field === 'all' ? 'All fields' : search.criteria.field} · {search.criteria.country || 'All locations'} · {search.criteria.source === 'all' ? 'All sources' : search.criteria.source}</p>
        {matches.slice(0, 10).map(group => {
          const job = listingForSource(group, search.criteria.source);
          return <div className="mini-job" key={group.id}><CompanyMark name={job.company}/>
            <div className="grow"><b>{job.title}</b><span>{job.company} · {job.location}</span></div>
            <a href={safeUrl(job.url)} target="_blank" rel="noreferrer" aria-label={'Open ' + job.title}><ArrowUpRight size={16}/></a></div>;
        })}
        {matches.length > 10 && <p className="fine">Showing 10 of {matches.length} new matches.</p>}
        {!matches.length && <p className="muted">No new matches in the current index.</p>}
        <div className="kit-actions"><button className="button secondary" onClick={() => onOpen(search.criteria)}>Open search</button>
          <button className="button secondary" disabled={loading || !matches.length} onClick={() => onSeen(search.id)}>Mark all seen</button>
          <button className="text-button" onClick={() => { if (window.confirm('Remove this saved search?')) onRemove(search.id); }}>Remove search</button></div>
      </section>;
    })}
  </div>;
}
function ResumeStudio({ profile, setProfile, jobs, resumeJob, setResumeJob, versions, saveVersion, storageWarning, onAts, onEdit }) {
  const versionKey = resumeJob || 'general';
  const previous = versions[versionKey];
  const compatible = previous && JSON.stringify(previous.sourceBullets) === JSON.stringify(profile.bullets);
  const [selected, setSelected] = useState(compatible ? previous.selected : null);
  const [overrides, setOverrides] = useState(compatible ? previous.overrides : {});
  const [savedNotice, setSavedNotice] = useState('');
  const [draft, setDraft] = useState(profile.bullets.join('\n'));
  const workingVersions = useRef({});
  const job = jobs.find(j => j.id === resumeJob);
  const bullets = profile.bullets.filter(Boolean);
  const included = selected || bullets.map((_, i) => i);
  const ranked = bullets.map((text, i) => ({ text, i, score: job ? skillCoverage(job, extractSkills(text)).matched.length : 0 })).sort((a, b) => b.score - a.score);
  const switchTarget = id => {
    workingVersions.current[versionKey] = { selected, overrides, sourceBullets: [...profile.bullets] };
    const next = workingVersions.current[id || 'general'] || versions[id || 'general'];
    const usable = next && JSON.stringify(next.sourceBullets) === JSON.stringify(profile.bullets);
    setSelected(usable ? next.selected : null);
    setOverrides(usable ? next.overrides : {});
    setSavedNotice('');
    setResumeJob(id);
  };
  const toggle = i => setSelected(included.includes(i) ? included.filter(n => n !== i) : [...included, i]);
  const editBullet = (i, text) => {
    setOverrides(old => ({ ...old, [i]: text }));
    setSavedNotice('');
  };
  const save = () => {
    saveVersion(versionKey, { sourceBullets: [...profile.bullets], selected: included, overrides, savedAt: new Date().toISOString() });
    setSavedNotice('Version saved in this browser.');
  };
  const applyImport = parsed => {
    const next = mergeImportedProfile(profile, parsed);
    setProfile(next);
    setDraft(next.bullets.join('\n'));
    workingVersions.current = {};
    setSelected(null);
    setOverrides({});
    setSavedNotice('Profile imported locally.');
  };
  return <div className="subpage"><div className="page-intro"><div className="eyebrow">APPLICATION MATERIALS</div><h1>Resume studio</h1><p>Select and reorder your own confirmed experience for a target role.</p></div>
    <div className="sim-grid"><section className="panel content-panel no-print"><h2>Resume details</h2>
      {profile.isSample && <div className="notice"><p>This is a sample profile. Set up your own profile before exporting or saving a resume.</p><button className="button secondary" onClick={onEdit}>Set up profile</button></div>}
      <label className="field-label">Target job<select value={resumeJob || ''} onChange={e => switchTarget(e.target.value)}><option value="">General resume</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}</select></label>
      {job && <p className="fine">Target skills · {(job.skills || []).join(', ') || 'No recognized skills'}. Review the source before tailoring.</p>}
      <ResumeEvidenceCheck job={job} profile={profile} selected={selected} overrides={overrides}/>
      <button className="button secondary" disabled={profile.isSample} onClick={() => onAts([
        profile.name, profile.headline, profile.contact, 'Experience',
        ...ranked.filter(b => included.includes(b.i)).map(b => overrides[b.i] ?? b.text),
        'Skills', ...profile.skills, profile.education && 'Education', profile.education
      ].filter(Boolean).join('\n'))}>Open ATS checker</button>
      <label className="field-label">Name<input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}/></label>
      <label className="field-label">Professional headline<input placeholder="e.g. Frontend Developer" value={profile.headline || ''} onChange={e => setProfile(p => ({ ...p, headline: e.target.value }))}/></label>
      <label className="field-label">Contact or portfolio link<input placeholder="Email · portfolio URL" value={profile.contact || ''} onChange={e => setProfile(p => ({ ...p, contact: e.target.value }))}/></label>
      <label className="field-label">Education<input placeholder="Degree · institution · year" value={profile.education || ''} onChange={e => setProfile(p => ({ ...p, education: e.target.value }))}/></label>
      <ResumeProfileImport currentProfile={profile} onApply={applyImport}/>
      <label className="field-label">Confirmed experience, one bullet per line<textarea rows="7" value={draft} onChange={e => setDraft(e.target.value)}/></label>
      <button className="button primary" onClick={() => { setProfile(p => ({ ...p, bullets: draft.split('\n').map(x => x.trim()).filter(Boolean) })); workingVersions.current = {}; setSelected(null); setOverrides({}); setSavedNotice('Experience updated.'); }}>Update evidence</button>
      <p className="fine">Only your supplied text is used. No invented skills or achievements.</p>
    </section>
    <section className="panel content-panel resume-preview"><div className="section-heading no-print"><h2>{profile.isSample ? 'Sample resume preview' : 'Resume preview'}</h2><button className="button secondary" disabled={profile.isSample} onClick={() => window.print()}>Print / PDF</button></div>
      {previous && !compatible && <p className="notice no-print">The master experience changed since this version was saved. Review the current bullets before saving a new version.</p>}
      {profile.isSample && <p className="sample-print-notice">Set up your profile before printing a resume.</p>}
      <div className={'paper' + (profile.isSample ? ' sample-resume-paper' : '')}><h2>{profile.name}</h2>{profile.headline && <p>{profile.headline}</p>}{profile.contact && <p>{profile.contact}</p>}<h3>Experience</h3>
      {ranked.map(b => {
        const current = overrides[b.i] ?? b.text;
        const suggestion = suggestWording(current);
        return <div className={'resume-bullet ' + (included.includes(b.i) ? '' : 'excluded')} key={b.i}>
          <label className="no-print"><input type="checkbox" checked={included.includes(b.i)} onChange={() => { toggle(b.i); setSavedNotice(''); }}/> Include</label>
          <p>• {current}</p>
          <details className="no-print"><summary>Review wording</summary>
            <p className="fine">Original evidence · {b.text}</p>
            <textarea aria-label="Edit resume bullet" value={current} onChange={e => editBullet(b.i, e.target.value)}/>
            {suggestion !== current && <button className="text-button" onClick={() => editBullet(b.i, suggestion)}>Use suggestion: {suggestion}</button>}
          </details>
        </div>;
      })}
      <h3>Skills</h3><p>{[...profile.skills].sort((a, b) => Number(job?.skills?.includes(b) || false) - Number(job?.skills?.includes(a) || false)).join(' · ')}</p>
      {profile.education && <><h3>Education</h3><p>{profile.education}</p></>}</div>
      <div className="modal-actions no-print"><button className="button primary" disabled={profile.isSample} onClick={save}>Save tailored version</button></div>
      {savedNotice && <p className="fine no-print" role="status">{storageWarning ? 'Changes are only in memory until browser storage is available.' : savedNotice}</p>}
    </section></div></div>;
}
export default function App({ initialAccount = null }) {
  const [account, setAccount] = useState(initialAccount);
  const [accountUnavailable, setAccountUnavailable] = useState(!initialAccount);
  const checkAccount = useCallback(async () => {
    const current = await loadAccount();
    setAccountUnavailable(!current);
    if (!current) return false;
    // Reload before opening a different workspace so storage is scoped at boot.
    if ((current.user?.id || null) !== (initialAccount?.user?.id || null)) {
      window.location.reload();
      return true;
    }
    setAccount(current);
    return true;
  }, [initialAccount]);
  const [authNotice] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('auth');
    return value === 'account_changed' ? 'The signed-in account changed. Please start again from this page.' : value === 'signed_in' ? 'Signed in successfully.' : value === 'linked' ? 'Sign-in method connected.' : value === 'link_conflict'
      ? 'That sign-in method belongs to another account.' : value === 'reauth'
      ? 'Sign out and sign in again before connecting a sign-in method.' : value ? 'Sign-in was cancelled or could not be completed. Please try again.' : '';
  });
  const [accountOpen, setAccountOpen] = useState(!!authNotice);
  useEffect(() => {
    if (authNotice) {
      const url = new URL(window.location.href);
      if (url.searchParams.get('auth') === 'signed_in') notifyAccountChange();
      url.searchParams.delete('auth');
      window.history.replaceState(null, '', url);
    }
    const check = checkAccount;
    window.addEventListener('focus', check);
    const onStorage = event => { if (event.key === 'jml-auth-change') window.location.reload(); };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', check);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authNotice, checkAccount]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [index, setIndex] = useState({ jobs: [], sourceStatus: [] });
  const [cacheReady, setCacheReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [health, setHealth] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 20000);
    let active = true;
    let receivedFresh = false;
    setLoading(true);
    setLoadError('');
    const cacheRead = readPublicIndexCache().then(cached => {
      if (!active) return;
      if (!receivedFresh && cached) setIndex(cached);
      setCacheReady(true);
    });
    fetch(indexUrl, { signal: controller.signal, cache: 'no-cache' }).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(data => {
      if (!validPublicIndex(data)) throw new Error('Invalid index');
      if (active) {
        receivedFresh = true;
        setIndex(data);
        void writePublicIndexCache(data);
      }
    }).catch(async () => {
      await cacheRead;
      if (active) setLoadError('The latest job index could not be loaded. Any cached results remain available.');
    }).finally(() => { clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [reload]);
  const [page, setPage] = useState(pageFromHash);
  useEffect(() => {
    const onHashChange = () => { setPage(pageFromHash()); setMenu(false); setHealth(false); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const [profile, setProfileState] = useState(() => readLocal('jml-profile', account?.user
    ? { name: account.user.name, country: 'India', skills: [], bullets: [], isSample: !account.profile,
      ...(account.profile || {}) } : initialProfile));
  const [decisionPlan, setDecisionPlan] = useState(() => decisionSettings(readLocal('jml-decision', {})));
  const [decisionReplay, setDecisionReplay] = useState(() => {
    const value = readLocal('jml-decision', {}).replay;
    return validDecisionReplay(value) ? value : null;
  });
  const storedDecision = useMemo(() => decisionReplay ? { ...decisionPlan, replay:decisionReplay } : decisionPlan, [decisionPlan, decisionReplay]);
  const [adoptedPlan, setAdoptedPlan] = useState(null);
  useEffect(() => { setAdoptedPlan(null); }, [account?.user?.id]);
  const [scenarios, setScenarios] = useState(() => readLocal('jml-scenarios', {}));
  const [saved, setSaved] = useState(() => readLocal('jml-saved', {}));
  const [versions, setVersions] = useState(() => readLocal('jml-versions', {}));
  const [kits, setKits] = useState(() => readLocal('jml-kits', {}));
  const [kitTarget, setKitTarget] = useState(() => readLocal('jml-kit-target', { job: null }));
  const [searchStore, setSearchStore] = useState(() => readLocal('jml-searches', { items: [] }));
  const [practiceStore, setPracticeStore] = useState(() => readLocal('jml-assessments', { active: null, history: [] }));
  const [storedReviews, setStoredReviews] = useState(() => readLocal('jml-listing-reviews', {}));
  const listingReviews = useMemo(() => validListingReviews(storedReviews) ? storedReviews : {}, [storedReviews]);
  // Group on source data so local edits cannot change the canonical role ID.
  const displayJobs = useMemo(() => groupListings(index.jobs.filter(job => !isExplicitlyExpired(job, now)), now).map(job => ({
    ...applyListingReview(job, listingReviews),
    ...(job.alternates ? { alternates:job.alternates.map(item => applyListingReview(item, listingReviews)) } : {})
  })), [index.jobs, listingReviews, now]);
  const reviewSignal = (id, skill, label) => {
    const job = index.jobs.find(item => item.id === id);
    if (job) setStoredReviews(old => updateListingReview(validListingReviews(old) ? old : {}, job, skill, label));
  };
  const resetReview = id => setStoredReviews(old => { const next = { ...old }; delete next[id]; return next; });
  const [searchPreset, setSearchPreset] = useState(null);
  const searches = Array.isArray(searchStore.items) ? searchStore.items : [];
  const [selected, setSelected] = useState(null);
  const [resumeJob, setResumeJob] = useState('');
  const [atsSeed, setAtsSeed] = useState('');
  const [atsTarget, setAtsTarget] = useState('');
  const [practiceSeed, setPracticeSeed] = useState(null);
  const [plannerContext, setPlannerContext] = useState(null);
  useEffect(() => { if (page !== 'practice') setPlannerContext(null); }, [page]);
  useEffect(() => { if (page !== 'ats' && atsSeed) setAtsSeed(''); }, [page, atsSeed]);
  useEffect(() => { if (page !== 'ats' && atsTarget) setAtsTarget(''); }, [page, atsTarget]);
  useEffect(() => { if (page !== 'simulator' && practiceSeed) setPracticeSeed(null); }, [page, practiceSeed]);
  const [modal, setModal] = useState(false);
  const [menu, setMenu] = useState(false);
  const sidebarRef = useRef(null);
  useDialogFocus(sidebarRef, () => setMenu(false), menu);
  const [storageWarning, setStorageWarning] = useState(false);
  const [storageConflicts, setStorageConflicts] = useState([]);
  const writer = useRef(null);
  if (!writer.current) writer.current = createWorkspaceWriter(() => window.localStorage, workspaceKey, BACKUP_KEYS);
  const [removed, setRemoved] = useState(null);
  const persistWorkspace = () => {
    const result = writer.current.write({ 'jml-profile': profile, 'jml-saved': saved, 'jml-versions': versions,
      'jml-decision': storedDecision, 'jml-kits': kits, 'jml-kit-target': kitTarget, 'jml-searches': searchStore,
      'jml-scenarios': scenarios, 'jml-assessments': practiceStore, 'jml-listing-reviews': listingReviews });
    setStorageWarning(result.unavailable);
    setStorageConflicts(result.conflicts);
  };
  useEffect(() => {
    persistWorkspace();
  }, [profile, saved, versions, storedDecision, kits, kitTarget, searchStore, scenarios, practiceStore, listingReviews, cacheReady]);
  useEffect(() => {
    if (!storageWarning && !storageConflicts.length) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [storageWarning, storageConflicts]);
  useEffect(() => {
    const onStorage = event => {
      const result = writer.current.observe(event.key);
      setStorageConflicts(result.conflicts);
      if (result.unavailable) setStorageWarning(true);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const media = window.matchMedia('(min-width: 851px)');
    const close = () => { if (media.matches) setMenu(false); };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, [menu]);
  const setProfile = value => setProfileState(value);
  const changeSaved = fn => setSaved(fn);
  const updateEntry = (id, fn) => changeSaved(old => old[id] ? { ...old, [id]: fn(old[id]) } : old);
  const updateApplicationStatus = (id, status) => {
    const entry = saved[id];
    if (!entry) return;
    if (status === 'Applied' && entry.status !== 'Applied') {
      const possible = applicationMatches(entry.job, saved, id);
      if ((wasSubmitted(entry) || possible.some(item => item.submitted)) &&
          !window.confirm('This role may already have an application. Record another applied status?')) return;
    }
    updateEntry(id, old => changeApplicationStatus(old, status));
  };
  const removeApplication = id => {
    if (!saved[id]) return;
    setRemoved({ id, entry: saved[id] });
    changeSaved(old => { const next = { ...old }; delete next[id]; return next; });
    setKitTarget(current => current.job?.id === id ? { job: null } : current);
  };
  const undoRemove = () => {
    if (!removed) return;
    changeSaved(old => ({ ...old, [removed.id]: removed.entry }));
    setRemoved(null);
  };
  const resumeJobs = useMemo(() => {
    const byId = new Map(index.jobs.map(job => [job.id, job]));
    for (const entry of Object.values(saved)) if (entry.job) byId.set(entry.job.id, entry.job);
    return [...byId.values()];
  }, [index.jobs, saved]);
  const toggleSave = job => {
    if (saved[job.id]) { removeApplication(job.id); return; }
    changeSaved(old => old[job.id] ? old : { ...old, [job.id]: createApplication(job) });
  };
  const navigate = p => {
    setPage(p); setMenu(false); setHealth(false);
    if (window.location.hash !== '#' + p) window.location.hash = p;
    window.scrollTo(0, 0);
  };
  const startResume = id => { setResumeJob(id); navigate('resume'); };
  const addPracticeToResume = (bullet, id) => {
    if (profile.isSample || !bullet) return;
    setProfile(p => ({ ...p, bullets:[...new Set([...(p.bullets || []), bullet])] }));
    startResume(id);
  };
  const openDailyJob = job => { setSearchPreset({ openDetail:true }); setSelected(job.id); navigate('discover'); };
  const startKit = (job, source = 'all') => {
    if (!job) return;
    const existingId = savedListingId(job, saved, source);
    const applicationId = existingId || job.id;
    // Opening a kit must never silently adopt a newer provider snapshot.
    const target = listingForApplication(job, existingId ? saved[existingId].job : null, applicationId);
    if (!existingId) changeSaved(old => ({ ...old, [applicationId]: createApplication(target) }));
    setKitTarget({ job: target });
    navigate('kit');
  };
  const saveSearch = (criteria, matches) => {
    const id = searchKey(criteria);
    if (searches.some(s => searchKey(s.criteria) === id)) return false;
    setSearchStore(old => ({ items: [...(old.items || []), markSearchSeen({ id, criteria, seen: [] }, matches)] }));
    return true;
  };
  const title = pages.find(p => p[0] === page)?.[1];
  const syncDate = new Date(fullSyncTime(index));
  const syncDateLabel = Number.isNaN(syncDate.getTime()) ? 'unknown' : syncDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const sourceFailed = index.sourceStatus.some(s => s.state !== 'ok');
  const indexState = indexFreshness(fullSyncTime(index), now);
  const healthRows = useMemo(() => sourceHealth(index, now), [index, now]);
  const indexOverdue = indexState === 'due' || indexState === 'stale';
  const syncLabel = 'Index checked ' + syncDateLabel + (indexOverdue ? ' · Refresh overdue' : '') + (sourceFailed ? ' · Feed issue' : '');
  return <div className="app-shell">
    <a className="skip-link" href="#main-content" onClick={e => {
      e.preventDefault(); document.getElementById('main-content')?.focus();
    }}>Skip to main content</a>
    <aside ref={sidebarRef} role={menu ? 'dialog' : undefined} aria-modal={menu || undefined} aria-label="Workspace navigation" className={'sidebar ' + (menu ? 'open' : '')}>
      <div className="brand"><span className="brand-mark"><WorkspaceMark/></span><div><b>Job Match Lab</b><small>Career workspace</small></div><button className="mobile-close" onClick={() => setMenu(false)} aria-label="Close menu"><PanelLeftClose size={18}/></button></div>
      <nav aria-label="Workspace">{pages.map(([id, label, Icon], index) => <React.Fragment key={id}>
        {(index === 0 || id === 'applications') && <div className="nav-label">{index === 0 ? 'Explore' : 'Application tools'}</div>}
        <button aria-current={page === id ? 'page' : undefined} className={'nav-item ' + (page === id ? 'current' : '')} onClick={() => navigate(id)}><Icon size={18}/><span>{label}</span></button>
      </React.Fragment>)}</nav>
      <div className="sidebar-bottom"><button className="account-entry" onClick={() => { setAccountOpen(true); setMenu(false); }}><Settings2 size={16}/> {account?.user ? 'Account settings' : 'Sign in / Account'}</button>
        <div className={'local-indicator' + (accountUnavailable ? ' account-offline' : '')}><span/> {accountUnavailable ? 'Account status unavailable' : account?.user ? 'Private account workspace' : 'Local workspace'}</div><button className="profile-button" onClick={() => { setModal(true); setMenu(false); }}><span className="avatar">{initials(profile.name)}</span><span><b>{profile.name}</b><small>{profile.country} · Edit profile</small></span><Settings2 size={16}/></button></div>
    </aside>
    {menu && <div className="menu-scrim" onClick={() => setMenu(false)}/>}
    <main id="main-content" className="main" tabIndex={-1}>
      <header className="topbar"><div className="crumb"><button className="mobile-menu" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><Menu size={20}/></button><LayoutDashboard size={16}/><span>Workspace</span><span className="slash">/</span><b>{title}</b></div>
      <button className="sync-label" onClick={() => setHealth(!health)} aria-expanded={health} aria-label={syncLabel + ' · Source health'}><span className={'sync-dot ' + (sourceFailed || indexState !== 'current' ? 'warning' : '')}/> <span className="sync-text">{syncLabel}</span><CircleHelp size={15}/></button></header>
      <div className="main-content">
      {health && <section className="panel content-panel source-health"><div className="section-heading"><h2>Source health</h2>
        <button className="button secondary" onClick={() => setHealth(false)}>Close source health</button></div>
        <p className="muted">Feed checks can fail or omit listings. A missing listing is not proof that a role has closed.</p>
        <p className="fine">Index status · {indexState}. Recent listings were observed within 48 hours. Retained listings are excluded from default comparisons.</p>
        {healthRows.map(s => <div className="mini-job" key={s.source}><div className="grow"><b>{s.source}</b><span>Checked {s.checkedAt ? new Date(s.checkedAt).toLocaleString() : 'unknown'}</span><span>Last successful check {s.lastSuccessAt ? new Date(s.lastSuccessAt).toLocaleString() : 'unknown'}</span>
          <span>Last successful check freshness · {s.freshness}</span>
          <span>{s.recent} recent · {s.retained} retained or unverified</span>
          {!!s.retained && <span>{s.retainedStates.not_in_latest_feed} absent from latest feed · {s.retainedStates.source_unavailable} source check failed · {s.retainedStates.stale} old · {s.retainedStates.unknown} time or state unknown</span>}
          {s.issue && <span>{s.issue}. Retained records stay marked until reobserved.</span>}
          {s.retryAt && <span>Next retry eligible after {new Date(s.retryAt).toLocaleString()} · scheduled checks may run later.</span>}
          {SOURCE_URLS[s.source] && <a href={SOURCE_URLS[s.source]} target="_blank" rel="noreferrer">Visit source <ArrowUpRight size={12}/></a>}
        </div><Pill tone={s.state === 'ok' && s.freshness === 'current' ? 'green' : 'amber'}>{s.state === 'ok' ? s.freshness : s.state}</Pill></div>)}</section>}
      {loadError && <div className="notice" role="alert">{loadError} <button className="text-button" onClick={() => setReload(n => n + 1)}>Retry loading</button></div>}
      {storageWarning && <div className="notice" role="alert">Browser storage is unavailable or full. Changes may be lost when you close this page.
        <button className="button secondary" onClick={persistWorkspace}>Retry saving workspace</button>
        <button className="button secondary" onClick={() => setAccountOpen(true)}>Open backup options</button>
      </div>}
      {!!storageConflicts.length && <div className="notice" role="alert">
        Another tab changed this workspace. Conflicting changes in this tab are held in memory.
        Download a workspace backup before reloading to keep this tab's version.
        <button className="button secondary" onClick={persistWorkspace}>Retry saving changes</button>
        <button className="button secondary" onClick={() => setAccountOpen(true)}>Open backup options</button>
        <button className="button secondary" onClick={() => {
          if (window.confirm('Reload the saved workspace? Download a backup first to keep changes held in this tab.')) window.location.reload();
        }}>Reload saved workspace</button>
      </div>}
      {removed && <div className="notice" role="status">Application removed. <button className="text-button" onClick={undoRemove}>Undo</button> <button className="text-button" onClick={() => setRemoved(null)}>Dismiss</button></div>}
      {page === 'start' && <FirstSteps profile={profile} jobs={displayJobs} now={now}
        loading={loading || !!loadError} onEdit={() => setModal(true)} onNavigate={navigate}
        practiceStore={practiceStore} setPracticeStore={setPracticeStore} onOpenJob={openDailyJob} onResume={startResume} onAddPractice={addPracticeToResume} saved={saved}/>}
      {page === 'discover' && <Discover key={JSON.stringify(searchPreset)} preset={searchPreset} onSaveSearch={saveSearch} onEdit={() => setModal(true)} onReview={reviewSignal} onResetReview={resetReview} profile={profile} jobs={displayJobs} saved={saved} toggleSave={toggleSave} selected={selected} setSelected={setSelected} setPage={navigate} startResume={startResume} startKit={startKit} loading={loading || !!loadError} now={now}/>}
      {page === 'searches' && <SavedSearches searches={searches} jobs={displayJobs} now={now} loading={loading || !!loadError}
        onBrowse={() => { setSearchPreset(null); navigate('discover'); }}
        onOpen={criteria => { setSearchPreset(criteria); navigate('discover'); }}
        onSeen={id => setSearchStore(old => ({ items: (old.items || []).map(s => s.id === id
          ? markSearchSeen(s, displayJobs.filter(j => matchesSearch(j, s.criteria, now))) : s) }))}
        onRemove={id => setSearchStore(old => ({ items: (old.items || []).filter(s => s.id !== id) }))}/>}
      {page === 'decision' && <Decision profile={profile} setProfile={setProfile} jobs={displayJobs} saved={saved} now={now}
        settings={decisionPlan} setSettings={setDecisionPlan} replay={decisionReplay} setReplay={setDecisionReplay} loading={loading} loadError={loadError} onSave={toggleSave} onResume={startResume}
        adopted={adoptedPlan} setAdopted={setAdoptedPlan}
        scenarios={scenarios} setScenarios={setScenarios}
        onEdit={() => setModal(true)} onExplore={() => navigate('discover')}/>}
      {page === 'simulator' && <Simulator profile={profile} jobs={displayJobs} now={now} initialScenario={practiceSeed}
        onAts={id => { setAtsTarget(id); setAtsSeed(''); navigate('ats'); }}
        onPractice={(taskId, scenario) => { setPlannerContext({ taskId, scenario }); navigate('practice'); }}/>}
      {page === 'applications' && <Applications saved={saved} jobs={index.jobs} now={now} updateEntry={updateEntry}
        indexAvailable={!loading && !loadError} profile={profile} versions={versions} listingSignals={listingReviews}
        storageProblem={storageWarning || storageConflicts.includes('jml-saved')}
        update={updateApplicationStatus}
        remove={removeApplication} onOpen={startResume} onKit={startKit}/>}
      {page === 'kit' && <><label className="field-label kit-selector">Choose a saved application
        <select value={kitTarget.job?.id || ''} onChange={e => {
          const job = saved[e.target.value]?.job;
          if (job) setKitTarget({ job });
          else if (!e.target.value) setKitTarget({ job: null });
        }}>
          <option value="">Choose a role</option>
          {kitTarget.job && !saved[kitTarget.job.id] && <option value={kitTarget.job.id}>{kitTarget.job.title} · {kitTarget.job.company}</option>}
          {Object.entries(saved).filter(([, entry]) => entry.job).map(([id, entry]) => <option key={id} value={id}>{entry.job.title} · {entry.job.company}</option>)}
        </select></label>
        <ApplicationKit key={kitTarget.job?.id || 'none'} job={kitTarget.job} profile={profile} saved={saved}
          data={kits[kitTarget.job?.id]} storageWarning={storageWarning} onBrowse={() => navigate('discover')}
          onResume={() => startResume(kitTarget.job.id)}
          onChange={value => setKits(old => ({ ...old, [kitTarget.job.id]: value }))}/>
        {saved[kitTarget.job?.id] && <section className="panel content-panel kit-page">
          <ApplicationActivity key={kitTarget.job.id} entry={saved[kitTarget.job.id]} today={localDay(now)} storageProblem={storageWarning || storageConflicts.includes('jml-saved')}
            onUpdate={fn => updateEntry(kitTarget.job.id, fn)}/>
        </section>}</>}
      {page === 'practice' && <PracticeLab store={practiceStore} setStore={setPracticeStore} storageWarning={storageWarning}
        initialTaskId={plannerContext?.taskId} onReturnPlanner={() => { setPracticeSeed(plannerContext?.scenario || null); navigate('simulator'); }}
        onSimulate={skills => { const scenario = plannerContext?.scenario; setPracticeSeed({ ...scenario, suggestedSkills:skills,
          skills:[...new Set([...(scenario?.skills || []), ...skills])] }); navigate('simulator'); }}/>}
      {page === 'ats' && <AtsChecker profile={profile} jobs={resumeJobs} initialJobId={atsTarget || (atsSeed ? resumeJob : '')} initialResume={atsSeed}/>}
      {page === 'resume' && <ResumeStudio key={profile.isSample ? 'sample' : 'confirmed'} profile={profile} setProfile={setProfile} onEdit={() => setModal(true)} jobs={resumeJobs} resumeJob={resumeJob} setResumeJob={setResumeJob}
        versions={versions} storageWarning={storageWarning} onAts={text => { setAtsSeed(text); navigate('ats'); }} saveVersion={(key, version) => setVersions(old => ({ ...old, [key]: version }))}/>}
      <footer><span><Target size={14}/> Job Match Lab</span><span>Source-linked insights · Private workspace</span></footer>
      </div>
    </main>
    {modal && <ProfileModal profile={profile} onClose={() => setModal(false)} onSave={p => { setProfile(p); setModal(false); }}/>}
    {accountOpen && <AccountModal account={account} accountUnavailable={accountUnavailable} onRetryAccount={checkAccount} profile={profile} setProfile={setProfile} onAccount={setAccount}
      workspace={{ 'jml-profile': profile, 'jml-saved': saved, 'jml-versions': versions, 'jml-decision': storedDecision,
        'jml-kits': kits, 'jml-kit-target': kitTarget, 'jml-searches': searchStore,
        'jml-scenarios': scenarios, 'jml-assessments': practiceStore, 'jml-listing-reviews': listingReviews }}
      onEdit={() => { setAccountOpen(false); setModal(true); }}
      initialNotice={authNotice} onClose={() => setAccountOpen(false)}/>}
  </div>;
}
