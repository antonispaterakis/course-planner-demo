import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Settings2, Sparkles, TriangleAlert } from 'lucide-react';
import { specializations, SPEC_TARGET } from '../data/courses';
import { NextStepGuide } from './NextStepGuide';

const COPY = {
  el: {
    eyebrow: 'Η εικόνα του πτυχίου σου', title: 'Σύνοψη σπουδών', planned: 'στο πλάνο', plannedLabel: 'ECTS στο πλάνο', passed: 'περασμένα', missing: 'λείπουν',
    review: 'Έλεγχος ECTS', health: 'Υγεία πλάνου', balanced: 'Ισορροπημένα εξάμηνα', overloaded: 'Υπερφορτωμένα',
    targets: 'Ειδικεύσεις στόχοι', noTargets: 'Δεν έχεις επιλέξει ειδικεύσεις ακόμη.',
    preferences: 'Προτιμήσεις', openPlan: 'Άνοιγμα πλάνου'
  },
  en: {
    eyebrow: 'Your degree at a glance', title: 'Study overview', planned: 'in the plan', plannedLabel: 'Planned ECTS', passed: 'passed', missing: 'missing',
    review: 'Review ECTS', health: 'Plan health', balanced: 'Balanced semesters', overloaded: 'Overloaded',
    targets: 'Target specializations', noTargets: 'You have not selected target specializations yet.',
    preferences: 'Preferences', openPlan: 'Open plan'
  }
};

export function OverviewScreen({
  lang = 'el',
  ectsSummary,
  passedEcts = 0,
  flowState,
  onFlowAction,
  selectedSpecIds = [],
  coursesInPlan = [],
  semesterLoads = [],
  onReviewEcts,
  onOpenPlan,
  onOpenQuiz
}) {
  const copy = COPY[lang] || COPY.el;
  const planned = ectsSummary?.totalPlannedEcts || 0;
  const total = ectsSummary?.totalGraduationEcts || 240;
  const gap = ectsSummary?.ectsGap || 0;
  const progress = Math.min(100, Math.round((planned / total) * 100));
  const overloaded = semesterLoads.filter(load => load.ects > 30);
  const balanced = semesterLoads.filter(load => load.ects >= 20 && load.ects <= 30);

  const targetSpecs = specializations
    .filter(spec => selectedSpecIds.includes(spec.id))
    .map(spec => ({
      ...spec,
      count: coursesInPlan.filter(course => course.specs?.includes(spec.id)).length
    }));

  return (
    <main className="premium-view premium-overview" data-app-view="overview">
      <header className="premium-overview__header">
        <div>
          <p className="premium-eyebrow"><Sparkles size={14} aria-hidden="true" /> {copy.eyebrow}</p>
          <h1>{copy.title}</h1>
        </div>
        <button type="button" className="premium-icon-button" onClick={onOpenQuiz} aria-label={copy.preferences}>
          <Settings2 size={20} />
        </button>
      </header>

      <section className="premium-degree-hero" aria-labelledby="premium-degree-title">
        <div className="premium-degree-hero__top">
          <div>
            <p id="premium-degree-title" className="premium-degree-hero__label">{copy.plannedLabel}</p>
            <p className="premium-degree-hero__number"><strong>{planned}</strong><span>/ {total}</span></p>
          </div>
          <div className="premium-degree-hero__mark" aria-hidden="true"><GraduationCap size={26} /></div>
        </div>
        <div className="premium-progress" role="progressbar" aria-label={`${copy.planned} ECTS`} aria-valuemin="0" aria-valuemax={total} aria-valuenow={Math.min(planned, total)} aria-valuetext={`${planned} / ${total} ECTS`}>
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="premium-degree-hero__stats">
          <span><strong>{passedEcts}</strong> {copy.passed}</span>
          <span className={gap > 0 ? 'is-warning' : 'is-success'}>
            {gap > 0 ? <TriangleAlert size={14} /> : <CheckCircle2 size={14} />}
            <strong>{gap}</strong> {copy.missing}
          </span>
        </div>
        <button type="button" className="premium-link-button" onClick={onReviewEcts}>
          {copy.review}<ArrowRight size={16} />
        </button>
      </section>

      <NextStepGuide
        flowState={flowState}
        lang={lang}
        onAction={onFlowAction}
        embedded
      />

      <div className="premium-overview__grid">
        <section className="premium-panel premium-plan-health">
          <header className="premium-panel__header"><h2>{copy.health}</h2></header>
          <div className="premium-health-grid">
            <div><strong>{balanced.length}</strong><span>{copy.balanced}</span></div>
            <div className={overloaded.length ? 'is-warning' : ''}><strong>{overloaded.length}</strong><span>{copy.overloaded}</span></div>
          </div>
          <button type="button" className="premium-secondary-button" onClick={onOpenPlan}>
            <BookOpen size={16} /> {copy.openPlan}
          </button>
        </section>

        <section className="premium-panel premium-targets">
          <header className="premium-panel__header"><h2>{copy.targets}</h2></header>
          {targetSpecs.length === 0 ? (
            <p className="premium-empty-copy">{copy.noTargets}</p>
          ) : (
            <div className="premium-target-list">
              {targetSpecs.map(spec => (
                <div className="premium-target" key={spec.id} style={{ '--target-color': spec.color }}>
                  <div><strong>{spec.short || spec.id}</strong><span>{spec.name}</span></div>
                  <span className="premium-target__score">{spec.count}/{SPEC_TARGET}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default OverviewScreen;
