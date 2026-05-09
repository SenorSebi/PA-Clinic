import { useCallback } from 'react';
import { useCaseContext } from '../context/CaseContext';
import type { Step1Criteria } from '../types/case';
import { computeScore, computeTriage, POINTS } from '../types/scoring';
import '../styles/step1.css';

// ─── Label-Maps ───────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<keyof Step1Criteria, string> = {
  biochemical:       'Biochemische Befunde',
  therapyResistance: 'Therapieresistenz',
  bloodPressure:     'Blutdruckstufe',
  organDamage:       'Organschäden',
  demographics:      'Demografie & Familienanamnese',
  imaging:           'Bildgebung',
};

type FlatKey = string;
const CRITERION_LABELS: Record<FlatKey, string> = {
  spontaneousHypokalemia:    'Spontane Hypokaliämie',
  diureticHypokalemia:       'Diuretika-induzierte Hypokaliämie',
  sodiumHigh:                'Erhöhtes Serum-Natrium',
  metabolicAlkalosis:        'Metabolische Alkalose',
  resistantHtn4Plus:         'Resistente Hypertonie (≥4 Medikamente)',
  controlledHtn3:            'Kontrollierte Hypertonie (3 Medikamente)',
  uncontrolledHtn2PlusHypoK: 'Unkontrollierte Hypertonie (≥2 Med.) + Hypokaliämie',
  stage2Htn:                 'Hypertonie Grad 2 (≥160/100 mmHg)',
  afib:                      'Vorhofflimmern',
  osasAndHtn:                'OSAS + Hypertonie',
  lvhCkdExcess:              'LVH / CKD (über Maß)',
  ageUnder40:                'Alter unter 40 Jahre',
  age40To50NoRisk:           'Alter 40–50 Jahre ohne Risikofaktoren',
  familyHistoryPaStroke:     'Familienanamnese: PA oder Schlaganfall',
  adrenalIncidentaloma:      'Adrenales Inzidentalom',
};

// ─── Triage-Anzeige ───────────────────────────────────────────────────────────

const TRIAGE_CONFIG = {
  HIGH_PRIORITY:   { label: 'Sofortige Zuweisung zur ARR-Testung',            cls: 'triage--high'     },
  EXTENDED_WORKUP: { label: 'Erweiterte Abklärung bei klinischem Verdacht',   cls: 'triage--extended' },
  LOW_PRIORITY:    { label: 'Niedrige Priorität: Routine-Screening',           cls: 'triage--low'      },
};

// ─── Component ────────────────────────────────────────────────────────────────

export function Step1Referral() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step1_referral;
  const { criteria, score, triageRecommendation, isApproved } = step;
  const triage = TRIAGE_CONFIG[triageRecommendation];

  // ─── Toggle Handler ─────────────────────────────────────────────────────────

  const toggle = useCallback(
    <C extends keyof Step1Criteria>(category: C, key: keyof Step1Criteria[C]) => {
      const updatedCriteria: Step1Criteria = {
        ...criteria,
        [category]: {
          ...criteria[category],
          [key]: !(criteria[category] as Record<string, boolean>)[key as string],
        },
      };
      const newScore = computeScore(updatedCriteria);
      const newTriage = computeTriage(updatedCriteria, newScore);
      dispatch({
        type: 'UPDATE_WORKFLOW',
        payload: {
          step1_referral: {
            ...step,
            criteria: updatedCriteria,
            score: newScore,
            triageRecommendation: newTriage,
          },
        },
      });
    },
    [criteria, dispatch, step]
  );

  // ─── Actions ────────────────────────────────────────────────────────────────

  const approve = () => {
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step1_referral: { ...step, isApproved: true } } });
    dispatch({ type: 'SET_STATUS', payload: '2_PREP' });
  };

  const reject = () => {
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step1_referral: { ...step, isApproved: false } } });
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="s1">
      <div className="view__header">
        <h1 className="view__title">Schritt 1 – Zuweisungskriterien</h1>
        <p className="view__subtitle">
          Aktivieren Sie alle zutreffenden Kriterien. Der Score und die Triage-Empfehlung
          werden automatisch berechnet.
        </p>
      </div>

      {/* ── Kategorie-Cards ─────────────────────────────────────────────────── */}
      <div className="s1__grid">
        {(Object.keys(criteria) as (keyof Step1Criteria)[]).map((cat) => (
          <div key={cat} className="s1__card">
            <h2 className="s1__card-title">{CATEGORY_LABELS[cat]}</h2>
            <ul className="s1__criteria-list">
              {(Object.keys(criteria[cat]) as string[]).map((key) => {
                const active = (criteria[cat] as Record<string, boolean>)[key];
                const pts = POINTS[key as keyof typeof POINTS];
                return (
                  <li key={key} className={`s1__criterion${active ? ' s1__criterion--active' : ''}`}>
                    <label className="s1__criterion-label">
                      <input
                        type="checkbox"
                        className="s1__checkbox"
                        checked={active}
                        onChange={() => toggle(cat, key as keyof Step1Criteria[typeof cat])}
                      />
                      <span className="s1__criterion-text">{CRITERION_LABELS[key]}</span>
                      <span className={`s1__badge s1__badge--${pts === 3 ? 'high' : pts === 2 ? 'mid' : 'low'}`}>
                        +{pts}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* ── Score-Bar ───────────────────────────────────────────────────────── */}
      <div className={`s1__triage-bar ${triage.cls}`}>
        <div className="s1__triage-left">
          <span className="s1__triage-score">{score} Pkt.</span>
          <span className="s1__triage-divider" />
          <span className="s1__triage-label">{triage.label}</span>
        </div>

        {isApproved === true && (
          <span className="s1__approved-badge">✓ Freigegeben</span>
        )}
        {isApproved === false && (
          <span className="s1__rejected-badge">✗ Abgelehnt</span>
        )}

        <div className="s1__actions">
          <button
            className="btn btn--ghost"
            onClick={reject}
            disabled={isApproved === false}
          >
            Zuweisung ablehnen
          </button>
          <button
            className="btn btn--primary"
            onClick={approve}
            disabled={isApproved === true}
          >
            Zuweisung freigeben →
          </button>
        </div>
      </div>
    </div>
  );
}
