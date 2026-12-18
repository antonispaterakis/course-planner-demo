import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, X, Sparkles } from 'lucide-react';
import { FLOW_STEPS, STEP_I18N } from '../lib/onboardingFlow';
import { t } from '../lib/i18n';
import '../styles/next-step.css';

export function NextStepGuide({ flowState, lang = 'el', onAction, onDismiss, embedded = false }) {
  const prefersReducedMotion = useReducedMotion();

  if (!flowState || !flowState.currentStep) return null;

  const { currentStep, completed = [], isComplete, shortfallEcts = 0 } = flowState;

  const stepIndex = FLOW_STEPS.indexOf(currentStep) + 1;

  const keys = STEP_I18N[currentStep];

  const title = isComplete ? t(lang, 'flow_done_title') : t(lang, keys.title);
  const desc = isComplete ? t(lang, 'flow_done_desc') : t(lang, keys.desc);

  const cta = isComplete ? t(lang, 'flow_export_cta') : t(lang, keys.cta);

  const showShortfall = currentStep === 'ects' && shortfallEcts > 0;

  return (
      <motion.aside
        className={`next-step${embedded ? ' next-step--embedded' : ''}${isComplete ? ' next-step--done' : ''}`}
        aria-live="polite"
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="next-step__top">
          <span className="next-step__counter">
            {isComplete
              ? <><Sparkles size={13} aria-hidden="true" /> {t(lang, 'flow_done_title')}</>
              : t(lang, 'flow_step_counter', { current: stepIndex, total: FLOW_STEPS.length })}
          </span>

          {onDismiss && (
            <button
              type="button"
              className="next-step__dismiss"
              onClick={onDismiss}
              aria-label={t(lang, 'flow_guide_dismiss')}
              style={{ minWidth: '44px', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <ol className="next-step__progress" aria-hidden="true">
          {FLOW_STEPS.map(step => (
            <li
              key={step}
              className={[
                'next-step__pip',
                completed.includes(step) ? 'is-done' : '',
                step === currentStep ? 'is-current' : ''
              ].filter(Boolean).join(' ')}
            />
          ))}
        </ol>
        <h2 className="next-step__title">{title}</h2>
        <p className="next-step__desc">{desc}</p>

        {showShortfall && (
          <p className="next-step__shortfall">
            {t(lang, 'flow_shortfall', { ects: shortfallEcts })}
          </p>
        )}

        <div className="next-step__actions">
          <button
            type="button"
            className="next-step__cta"
            onClick={() => onAction?.(isComplete ? 'export' : currentStep)}
            style={{ minHeight: '44px', minWidth: '44px' }}
          >
            {isComplete ? <Check size={16} aria-hidden="true" /> : null}
            <span>{cta}</span>
            {!isComplete && <ArrowRight size={16} aria-hidden="true" />}
          </button>

          {isComplete && onDismiss && (
            <button
              type="button"
              className="next-step__secondary"
              onClick={onDismiss}
              style={{ minHeight: '44px', minWidth: '44px' }}
            >
              {t(lang, 'flow_done_cta')}
            </button>
          )}

          {!isComplete && completed.includes('upload') && (
            <button
              type="button"
              className="next-step__secondary"
              onClick={() => onAction?.('export')}
              style={{ minHeight: '44px', minWidth: '44px' }}
            >
              {t(lang, 'flow_export_cta')}
            </button>
          )}
        </div>
      </motion.aside>
  );
}

export default NextStepGuide;
