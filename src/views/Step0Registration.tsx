import { useCaseContext } from '../context/CaseContext';
import type { Gender, PatientInfo } from '../types/case';
import '../styles/step0.css';

const GENDERS: Gender[] = ['Männlich', 'Weiblich', 'Divers'];

export function Step0Registration() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step0_patientRegistration;
  const { patientInfo, isComplete } = step;

  const patch = (p: Partial<PatientInfo>) =>
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: {
        step0_patientRegistration: {
          ...step,
          patientInfo: { ...patientInfo, ...p },
        },
      },
    });

  const canSubmit = patientInfo.name.trim().length > 1 && patientInfo.age !== null && patientInfo.gender !== '';

  const submit = () => {
    if (!canSubmit) return;
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: { step0_patientRegistration: { ...step, isComplete: true } },
    });
    dispatch({ type: 'SET_STATUS', payload: '1_REFERRAL' });
  };

  return (
    <div className="s0">
      <div className="s0__hero">
        <span className="s0__hero-icon">🫀</span>
        <div>
          <h1 className="s0__hero-title">Neue Patientenakte anlegen</h1>
          <p className="s0__hero-sub">PHA Fast-Track Clinic · Schritt 0 von 6</p>
        </div>
      </div>

      <div className="s0__card">
        <h2 className="s0__card-title">Patientendaten</h2>

        <div className="s0__form">
          {/* Name */}
          <label className="s0__field">
            <span className="s0__label">Vollständiger Name <span className="s0__required">*</span></span>
            <input
              type="text"
              className="s0__input"
              placeholder="Nachname, Vorname"
              value={patientInfo.name}
              onChange={(e) => patch({ name: e.target.value })}
              autoFocus
            />
          </label>

          {/* Alter */}
          <label className="s0__field">
            <span className="s0__label">Alter (Jahre) <span className="s0__required">*</span></span>
            <input
              type="number"
              className="s0__input s0__input--sm"
              placeholder="—"
              min={1}
              max={120}
              value={patientInfo.age ?? ''}
              onChange={(e) => patch({ age: e.target.value ? parseInt(e.target.value) : null })}
            />
          </label>

          {/* Geschlecht */}
          <fieldset className="s0__field s0__field--fieldset">
            <legend className="s0__label">Geschlecht <span className="s0__required">*</span></legend>
            <div className="s0__gender-options">
              {GENDERS.map((g) => (
                <label
                  key={g}
                  className={`s0__gender-option${patientInfo.gender === g ? ' s0__gender-option--active' : ''}`}
                >
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    checked={patientInfo.gender === g}
                    onChange={() => patch({ gender: g })}
                  />
                  {g}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="s0__actions">
          {isComplete && <span className="s1__approved-badge">✓ Akte angelegt</span>}
          <button className="btn btn--primary s0__submit-btn" onClick={submit} disabled={!canSubmit || isComplete}>
            Akte anlegen &amp; Zu Zuweisungskriterien →
          </button>
        </div>
      </div>
    </div>
  );
}
