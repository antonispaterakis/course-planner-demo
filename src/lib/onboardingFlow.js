export const FLOW_STEPS = ['upload', 'quiz', 'specs', 'autofill', 'ects', 'export'];

export const STEP_I18N = {
  upload: {
    title: 'flow_upload_title',
    desc: 'flow_upload_desc',
    cta: 'flow_upload_cta'
  },
  quiz: {
    title: 'flow_quiz_title',
    desc: 'flow_quiz_desc',
    cta: 'flow_quiz_cta'
  },
  specs: {
    title: 'flow_specs_title',
    desc: 'flow_specs_desc',
    cta: 'flow_specs_cta'
  },
  autofill: {
    title: 'flow_autofill_title',
    desc: 'flow_autofill_desc',
    cta: 'flow_autofill_cta'
  },
  ects: {
    title: 'flow_ects_title',
    desc: 'flow_ects_desc',
    cta: 'flow_ects_cta'
  },
  export: {
    title: 'flow_export_title',
    desc: 'flow_export_desc',
    cta: 'flow_export_cta'
  }
};

function readShortfall(ectsSummary) {
  if (!ectsSummary || typeof ectsSummary !== 'object') return 0;
  const gap = ectsSummary.ectsGap;
  if (typeof gap !== 'number' || !Number.isFinite(gap) || gap < 0) return 0;
  return gap;
}

function hasEctsSummary(ectsSummary) {
  return Boolean(
    ectsSummary &&
    typeof ectsSummary === 'object' &&
    typeof ectsSummary.ectsGap === 'number' &&
    Number.isFinite(ectsSummary.ectsGap) &&
    ectsSummary.ectsGap >= 0
  );
}

export function computeFlowState({
  hasProfile,
  hasQuiz,
  selectedSpecIds,
  planIsAutofilled,
  ectsSummary
} = {}) {
  const shortfallEcts = readShortfall(ectsSummary);

  const satisfied = {
    upload: hasProfile === true,
    quiz: hasQuiz === true,
    specs: Array.isArray(selectedSpecIds) && selectedSpecIds.length > 0,
    autofill: planIsAutofilled === true,

    ects: hasEctsSummary(ectsSummary) && shortfallEcts === 0,

    export: false
  };

  const completed = [];
  for (const step of FLOW_STEPS) {
    if (!satisfied[step]) break;
    completed.push(step);
  }

  const currentStep = FLOW_STEPS.find(step => !completed.includes(step));

  const stateSteps = FLOW_STEPS.filter(step => step !== 'export');
  const isComplete = stateSteps.every(step => completed.includes(step));

  return { currentStep, completed, isComplete, shortfallEcts };
}
