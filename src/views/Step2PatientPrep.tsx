import { useState, useRef, useId } from 'react';
import { useCaseContext } from '../context/CaseContext';
import type {
  Comorbidities, Medication, Abpm24h, DippingStatus,
  DiabetesType, ThyroidFunction, HeartFailureType, CkdStage,
} from '../types/case';
import { MEDICATION_DB, CLASS_COLORS } from '../data/medications';
import '../styles/step2.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const DIPPING_OPTIONS: DippingStatus[] = ['Ausstehend', 'Dipper', 'Non-Dipper', 'Reverse-Dipper', 'Extreme-Dipper'];
const FREQUENCY_OPTIONS = ['1-0-0', '0-1-0', '0-0-1', '1-0-1', '1-1-0', '0-1-1', '1-1-1'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ClassBadge({ cls }: { cls: string }) {
  const color = CLASS_COLORS[cls] ?? { bg: '#f1f5f9', text: '#475569' };
  return (
    <span className="s2__class-badge" style={{ background: color.bg, color: color.text }}>
      {cls}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="s2__section-title">{children}</h2>;
}

// ─── Sektion A: Komorbiditäten ────────────────────────────────────────────────

function ComorbiditiesSection({
  comorbidities,
  onChange,
}: {
  comorbidities: Comorbidities;
  onChange: (c: Comorbidities) => void;
}) {
  const { cardiac, cerebral, metabolic } = comorbidities;

  const patchCardiac  = (p: Partial<Comorbidities['cardiac']>)  =>
    onChange({ ...comorbidities, cardiac:  { ...cardiac,  ...p } });
  const patchCerebral = (p: Partial<Comorbidities['cerebral']>) =>
    onChange({ ...comorbidities, cerebral: { ...cerebral, ...p } });
  const patchMetabolic = (p: Partial<Comorbidities['metabolic']>) =>
    onChange({ ...comorbidities, metabolic: { ...metabolic, ...p } });

  return (
    <section className="s2__section">
      <SectionTitle>A – Komorbiditäten</SectionTitle>

      <div className="s2__comorbidity-grid">

        {/* ── Kardial ─────────────────────────────────────────────────────── */}
        <div className="s2__comorbidity-card">
          <h3 className="s2__comorbidity-card-title">❤ Kardial</h3>

          {/* KHK */}
          <label className="s2__check-row">
            <input type="checkbox" checked={cardiac.khk.active}
              onChange={(e) => patchCardiac({ khk: { ...cardiac.khk, active: e.target.checked } })} />
            <span>Koronare Herzkrankheit (KHK)</span>
          </label>
          {cardiac.khk.active && (
            <textarea
              className="s2__textarea"
              placeholder="Infarkte / Angios (Freitext)…"
              value={cardiac.khk.history}
              onChange={(e) => patchCardiac({ khk: { ...cardiac.khk, history: e.target.value } })}
            />
          )}

          {/* VHF */}
          <label className="s2__check-row">
            <input type="checkbox" checked={cardiac.vhf}
              onChange={(e) => patchCardiac({ vhf: e.target.checked })} />
            <span>Vorhofflimmern (VHF)</span>
          </label>

          {/* LVH */}
          <label className="s2__check-row">
            <input type="checkbox" checked={cardiac.lvh}
              onChange={(e) => patchCardiac({ lvh: e.target.checked })} />
            <span>Bekannte LVH</span>
          </label>

          {/* Herzinsuffizienz */}
          <div className="s2__radio-group">
            <span className="s2__radio-group-label">Herzinsuffizienz</span>
            {([null, 'HFpEF', 'HFrEF'] as HeartFailureType[]).map((v) => (
              <label key={String(v)} className={`s2__radio-pill${cardiac.heartFailure === v ? ' s2__radio-pill--active' : ''}`}>
                <input type="radio" name="heartFailure" checked={cardiac.heartFailure === v}
                  onChange={() => patchCardiac({ heartFailure: v })} />
                {v === null ? 'Keine' : v}
              </label>
            ))}
          </div>
        </div>

        {/* ── Cerebral ────────────────────────────────────────────────────── */}
        <div className="s2__comorbidity-card">
          <h3 className="s2__comorbidity-card-title">🧠 Cerebral</h3>

          <label className="s2__check-row">
            <input type="checkbox" checked={cerebral.cavk.active}
              onChange={(e) => patchCerebral({ cavk: { ...cerebral.cavk, active: e.target.checked } })} />
            <span>Cerebrovaskuläre AVK (cAVK)</span>
          </label>
          {cerebral.cavk.active && (
            <textarea
              className="s2__textarea"
              placeholder="Insulte / Blutungen (Freitext)…"
              value={cerebral.cavk.history}
              onChange={(e) => patchCerebral({ cavk: { ...cerebral.cavk, history: e.target.value } })}
            />
          )}
        </div>

        {/* ── Renal ───────────────────────────────────────────────────────── */}
        <div className="s2__comorbidity-card">
          <h3 className="s2__comorbidity-card-title">🫘 Renal / Niere</h3>

          <label className="s2__check-row">
            <input type="checkbox" checked={comorbidities.renal.active}
              onChange={(e) => onChange({
                ...comorbidities,
                renal: { ...comorbidities.renal, active: e.target.checked, stage: e.target.checked ? comorbidities.renal.stage : null },
              })} />
            <span>Chronische Nierenerkrankung (CKD)</span>
          </label>

          {comorbidities.renal.active && (
            <label className="s2__edit-label" style={{ marginLeft: 24 }}>
              Stufe (CKD-Stadium)
              <select
                className="s2__input s2__input--sm"
                value={comorbidities.renal.stage ?? ''}
                onChange={(e) => onChange({
                  ...comorbidities,
                  renal: { ...comorbidities.renal, stage: (e.target.value as CkdStage) || null },
                })}
              >
                <option value="">— wählen —</option>
                {(['G1','G2','G3','G4','G5'] as CkdStage[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          )}

          <label className="s2__edit-label">
            Baseline Kreatinin (mg/dL)
            <input
              type="text"
              className="s2__input"
              placeholder="z.B. 1.1"
              value={comorbidities.renal.baselineKrea}
              onChange={(e) => onChange({ ...comorbidities, renal: { ...comorbidities.renal, baselineKrea: e.target.value } })}
            />
          </label>

          <label className="s2__edit-label">
            Baseline eGFR (ml/min/1.73m²)
            <input
              type="text"
              className="s2__input"
              placeholder="z.B. 68"
              value={comorbidities.renal.baselineEgfr}
              onChange={(e) => onChange({ ...comorbidities, renal: { ...comorbidities.renal, baselineEgfr: e.target.value } })}
            />
          </label>
        </div>

        {/* ── Metabolisch ─────────────────────────────────────────────────── */}
        <div className="s2__comorbidity-card">
          <h3 className="s2__comorbidity-card-title">⚗ Metabolisch</h3>

          {/* Diabetes */}
          <div className="s2__radio-group">
            <span className="s2__radio-group-label">Diabetes mellitus</span>
            {([null, 'Typ 1', 'Typ 2'] as DiabetesType[]).map((v) => (
              <label key={String(v)} className={`s2__radio-pill${metabolic.diabetes.type === v ? ' s2__radio-pill--active' : ''}`}>
                <input type="radio" name="diabetes" checked={metabolic.diabetes.type === v}
                  onChange={() => patchMetabolic({ diabetes: { ...metabolic.diabetes, type: v, insulinDependent: false } })} />
                {v === null ? 'Kein' : v}
              </label>
            ))}
          </div>
          {metabolic.diabetes.type === 'Typ 2' && (
            <label className="s2__check-row s2__check-row--indent">
              <input type="checkbox" checked={metabolic.diabetes.insulinDependent}
                onChange={(e) => patchMetabolic({ diabetes: { ...metabolic.diabetes, insulinDependent: e.target.checked } })} />
              <span>Insulinpflichtig</span>
            </label>
          )}

          {/* Schilddrüse */}
          <div className="s2__radio-group">
            <span className="s2__radio-group-label">Schilddrüse</span>
            {([null, 'Überfunktion', 'Unterfunktion'] as ThyroidFunction[]).map((v) => (
              <label key={String(v)} className={`s2__radio-pill${metabolic.thyroid.function === v ? ' s2__radio-pill--active' : ''}`}>
                <input type="radio" name="thyroid" checked={metabolic.thyroid.function === v}
                  onChange={() => patchMetabolic({ thyroid: { function: v, substitution: false } })} />
                {v === null ? 'Normal' : v}
              </label>
            ))}
          </div>
          {metabolic.thyroid.function !== null && (
            <label className="s2__check-row s2__check-row--indent">
              <input type="checkbox" checked={metabolic.thyroid.substitution}
                onChange={(e) => patchMetabolic({ thyroid: { ...metabolic.thyroid, substitution: e.target.checked } })} />
              <span>Laufende Substitution</span>
            </label>
          )}

          {/* Hyperlipidämie */}
          <label className="s2__check-row">
            <input type="checkbox" checked={metabolic.hyperlipidemia}
              onChange={(e) => patchMetabolic({ hyperlipidemia: e.target.checked })} />
            <span>Hyperlipidämie</span>
          </label>
        </div>

      </div>
    </section>
  );
}

// ─── Sektion B: Medikation ────────────────────────────────────────────────────

function MedicationSection({
  medications,
  onChange,
}: {
  medications: Medication[];
  onChange: (m: Medication[]) => void;
}) {
  const [query, setQuery]         = useState('');
  const [suggestions, setSugg]    = useState<typeof MEDICATION_DB>([]);
  const [showSugg, setShowSugg]   = useState(false);
  const [editRow, setEditRow]     = useState<{ name: string; drugClass: string; dosageMg: number; frequency: string } | null>(null);
  const idPrefix                  = useId();
  const _ref                      = useRef<HTMLDivElement>(null);

  const handleQuery = (v: string) => {
    setQuery(v);
    if (!v) { setSugg([]); setShowSugg(false); setEditRow(null); return; }
    const q = v.toLowerCase();
    setSugg(MEDICATION_DB.filter((m) => m.name.toLowerCase().includes(q) || m.drugClass.toLowerCase().includes(q)));
    setShowSugg(true);
  };

  const selectSugg = (tpl: typeof MEDICATION_DB[0]) => {
    setEditRow({ name: tpl.name, drugClass: tpl.drugClass, dosageMg: tpl.defaultMg, frequency: '1-0-0' });
    setQuery(tpl.name);
    setShowSugg(false);
  };

  const addMed = () => {
    if (!editRow) return;
    onChange([...medications, { id: `${idPrefix}-${Date.now()}`, ...editRow }]);
    setQuery(''); setEditRow(null);
  };

  return (
    <section className="s2__section">
      <SectionTitle>B – Aktuelle Medikation</SectionTitle>

      <div className="s2__combobox-wrap" ref={_ref}>
        <div className="s2__combobox-field">
          <input
            type="text"
            className="s2__input s2__input--combo"
            placeholder="Medikament suchen (Name oder Klasse)…"
            value={query}
            onChange={(e) => handleQuery(e.target.value)}
            onFocus={() => query && setShowSugg(true)}
            onBlur={() => setTimeout(() => setShowSugg(false), 150)}
            autoComplete="off"
          />
          {showSugg && suggestions.length > 0 && (
            <ul className="s2__suggestions">
              {suggestions.map((m) => (
                <li key={m.name} className="s2__suggestion-item" onMouseDown={() => selectSugg(m)}>
                  <span className="s2__suggestion-name">{m.name}</span>
                  <ClassBadge cls={m.drugClass} />
                  <span className="s2__suggestion-default">{m.defaultMg} mg</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {editRow && (
          <div className="s2__edit-row">
            <ClassBadge cls={editRow.drugClass} />
            <label className="s2__edit-label">
              Dosis (mg)
              <input type="number" className="s2__input s2__input--sm"
                value={editRow.dosageMg} min={0} step={0.5}
                onChange={(e) => setEditRow({ ...editRow, dosageMg: parseFloat(e.target.value) || 0 })} />
            </label>
            <label className="s2__edit-label">
              Frequenz
              <select className="s2__input s2__input--sm" value={editRow.frequency}
                onChange={(e) => setEditRow({ ...editRow, frequency: e.target.value })}>
                {FREQUENCY_OPTIONS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <button className="btn btn--primary" onClick={addMed}>+ Hinzufügen</button>
          </div>
        )}
      </div>

      {medications.length > 0 ? (
        <table className="s2__med-table">
          <thead>
            <tr><th>Medikament</th><th>Klasse</th><th>Dosis</th><th>Frequenz</th><th /></tr>
          </thead>
          <tbody>
            {medications.map((med) => (
              <tr key={med.id} className="s2__med-row">
                <td className="s2__med-name">{med.name}</td>
                <td><ClassBadge cls={med.drugClass} /></td>
                <td className="s2__med-dose">{med.dosageMg} mg</td>
                <td className="s2__med-freq">{med.frequency}</td>
                <td>
                  <button className="s2__delete-btn"
                    onClick={() => onChange(medications.filter((m) => m.id !== med.id))}>×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="s2__empty">Noch keine Medikamente erfasst.</p>
      )}
    </section>
  );
}

// ─── Sektion C: ABPM ──────────────────────────────────────────────────────────

function AbpmSection({ abpm24h, onChange }: { abpm24h: Abpm24h; onChange: (a: Abpm24h) => void }) {
  const patch = (p: Partial<Abpm24h>) => onChange({ ...abpm24h, ...p });

  return (
    <section className="s2__section">
      <SectionTitle>C – 24h-Blutdruck (ABPM)</SectionTitle>

      <div className="s2__abpm-grid">
        <div className="s2__abpm-card s2__abpm-card--day">
          <span className="s2__abpm-period">☀ Tagphase</span>
          <label className="s2__abpm-label">
            Systolisch (mmHg)
            <input type="number" className="s2__input s2__abpm-input" placeholder="—"
              value={abpm24h.daySystolic ?? ''} min={60} max={300}
              onChange={(e) => patch({ daySystolic: e.target.value ? Number(e.target.value) : null })} />
          </label>
          <label className="s2__abpm-label">
            Diastolisch (mmHg)
            <input type="number" className="s2__input s2__abpm-input" placeholder="—"
              value={abpm24h.dayDiastolic ?? ''} min={30} max={200}
              onChange={(e) => patch({ dayDiastolic: e.target.value ? Number(e.target.value) : null })} />
          </label>
        </div>

        <div className="s2__abpm-card s2__abpm-card--night">
          <span className="s2__abpm-period">🌙 Nachtphase</span>
          <label className="s2__abpm-label">
            Systolisch (mmHg)
            <input type="number" className="s2__input s2__abpm-input" placeholder="—"
              value={abpm24h.nightSystolic ?? ''} min={60} max={300}
              onChange={(e) => patch({ nightSystolic: e.target.value ? Number(e.target.value) : null })} />
          </label>
          <label className="s2__abpm-label">
            Diastolisch (mmHg)
            <input type="number" className="s2__input s2__abpm-input" placeholder="—"
              value={abpm24h.nightDiastolic ?? ''} min={30} max={200}
              onChange={(e) => patch({ nightDiastolic: e.target.value ? Number(e.target.value) : null })} />
          </label>
        </div>

        <div className="s2__abpm-card s2__abpm-card--dipping">
          <span className="s2__abpm-period">⟳ Dipping-Status</span>
          <div className="s2__dipping-options">
            {DIPPING_OPTIONS.map((opt) => (
              <label key={opt} className={`s2__dipping-option${abpm24h.dippingStatus === opt ? ' s2__dipping-option--active' : ''}`}>
                <input type="radio" name="dippingStatus" value={opt}
                  checked={abpm24h.dippingStatus === opt}
                  onChange={() => patch({ dippingStatus: opt })} />
                {opt}
              </label>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step2PatientPrep() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step2_patientPrep;
  const { comorbidities, medications, abpm24h, isComplete } = step;

  const patchStep = (patch: Partial<typeof step>) =>
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step2_patientPrep: { ...step, ...patch } } });

  const complete = () => {
    patchStep({ isComplete: true });
    dispatch({ type: 'SET_STATUS', payload: '3_CLINIC' });
  };

  return (
    <div className="s2">
      <div className="view__header">
        <h1 className="view__title">Schritt 2 – Anamnese & Vorbefunde</h1>
        <p className="view__subtitle">
          Komorbiditäten, aktuelle Medikation und 24h-Blutdruckmessung dokumentieren.
        </p>
      </div>

      <ComorbiditiesSection
        comorbidities={comorbidities}
        onChange={(c) => patchStep({ comorbidities: c })}
      />

      <MedicationSection
        medications={medications}
        onChange={(m) => patchStep({ medications: m })}
      />

      <AbpmSection
        abpm24h={abpm24h}
        onChange={(a) => patchStep({ abpm24h: a })}
      />

      <div className="s2__action-bar">
        {isComplete && <span className="s1__approved-badge">✓ Schritt 2 abgeschlossen</span>}
        <div style={{ flex: 1 }} />
        <button className="btn btn--primary" onClick={complete} disabled={isComplete}>
          Schritt 2 abschließen →
        </button>
      </div>
    </div>
  );
}
