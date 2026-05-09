import { STEPS, STATUS_ORDER } from '../../types/case';
import { useCaseContext } from '../../context/CaseContext';
import type { CaseStatus } from '../../types/case';

function stepState(current: CaseStatus, stepId: CaseStatus): 'done' | 'active' | 'pending' {
  const ci = STATUS_ORDER.indexOf(current);
  const si = STATUS_ORDER.indexOf(stepId);
  if (si < ci) return 'done';
  if (si === ci) return 'active';
  return 'pending';
}

export function Sidebar() {
  const { state, dispatch } = useCaseContext();
  const patient = state.workflow.step0_patientRegistration.patientInfo;

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__brand-icon">🫀</span>
        <span className="sidebar__brand-text">PHA Fast-Track</span>
      </div>

      {patient.name ? (
        <div className="sidebar__case-id">
          <strong>{patient.name}</strong>
          {patient.age && <span className="sidebar__case-meta">, {patient.age} J.</span>}
          {patient.gender && <span className="sidebar__case-meta"> · {patient.gender}</span>}
        </div>
      ) : state.caseId ? (
        <div className="sidebar__case-id">
          Fall-ID: <strong>{state.caseId}</strong>
        </div>
      ) : null}

      <nav className="sidebar__nav">
        {STEPS.map((step, idx) => {
          const sState = stepState(state.currentStatus, step.id);
          return (
            <button
              key={step.id}
              className={`sidebar__step sidebar__step--${sState}`}
              onClick={() => dispatch({ type: 'SET_STATUS', payload: step.id })}
              aria-current={sState === 'active' ? 'step' : undefined}
            >
              <span className="sidebar__step-number">{idx}</span>
              <span className="sidebar__step-label">{step.shortLabel}</span>
              {sState === 'done' && <span className="sidebar__step-check">✓</span>}
            </button>
          );
        })}
      </nav>

      <button className="sidebar__reset" onClick={() => dispatch({ type: 'RESET' })}>
        Neuer Fall
      </button>
    </aside>
  );
}
