import { useCaseContext } from '../context/CaseContext';
import type { TripleA, Metanephrines, PocVBGA, UrineSpontaneous } from '../types/case';
import '../styles/step3.css';

// ─── Field Definitions ────────────────────────────────────────────────────────

interface FieldDef<K extends string> {
  key: K;
  label: string;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
}

const TRIPLE_A_FIELDS: FieldDef<keyof TripleA>[] = [
  { key: 'angiotensin1', label: 'Angiotensin I',          unit: 'pmol/L',         step: 0.01, min: 0 },
  { key: 'angiotensin2', label: 'Angiotensin II',         unit: 'pmol/L',         step: 0.01, min: 0 },
  { key: 'aldosteronMS', label: 'Aldosteron MS',          unit: 'pmol/L',         step: 0.1,  min: 0 },
  { key: 'praS',         label: 'PRA-S (Renin-Aktivität)', unit: 'pmol/L / pmol/L', step: 0.01, min: 0 },
  { key: 'aceS',         label: 'ACE-S (ACE-Aktivität)',  unit: 'pmol/L / pmol/L', step: 0.01, min: 0 },
  { key: 'aa2R',         label: 'AA2-R (Aldo/Angio2 Ratio)', unit: 'pmol/L / pmol/L', step: 0.001, min: 0 },
];

const METANEPHRINE_FIELDS: FieldDef<keyof Metanephrines>[] = [
  { key: 'metanephrine',    label: 'Metanephrin',    unit: 'pg/mL', step: 0.1, min: 0 },
  { key: 'normetanephrine', label: 'Normetanephrin', unit: 'pg/mL', step: 0.1, min: 0 },
];

const VBGA_FIELDS: FieldDef<keyof PocVBGA>[] = [
  { key: 'ph',         label: 'pH-Wert',       unit: '',       step: 0.001, min: 6.5, max: 8.0 },
  { key: 'pco2',       label: 'pCO₂',          unit: 'mmHg',   step: 0.1,  min: 0 },
  { key: 'potassium',  label: 'Kalium (K)',     unit: 'mmol/L', step: 0.1,  min: 0 },
  { key: 'chloride',   label: 'Chlorid (Cl)',   unit: 'mmol/L', step: 0.1,  min: 0 },
  { key: 'sodium',     label: 'Natrium (Na)',   unit: 'mmol/L', step: 0.1,  min: 0 },
  { key: 'hco3',       label: 'HCO₃',          unit: 'mmol/L', step: 0.1,  min: 0 },
  { key: 'baseExcess', label: 'Base Excess (BE)', unit: 'mmol/L', step: 0.1, min: -30, max: 30 },
];

const URINE_FIELDS: FieldDef<keyof UrineSpontaneous>[] = [
  { key: 'sodium',   label: 'Natrium (UNa)',  unit: 'mmol/L', step: 0.1, min: 0 },
  { key: 'chloride', label: 'Chlorid (UCl)',  unit: 'mmol/L', step: 0.1, min: 0 },
  { key: 'potassium',label: 'Kalium (UK)',    unit: 'mmol/L', step: 0.1, min: 0 },
];

// ─── Reusable Input with Unit Suffix ─────────────────────────────────────────

interface LabInputProps {
  label: string;
  unit: string;
  value: number | null;
  step?: number;
  min?: number;
  max?: number;
  onChange: (v: number | null) => void;
}

function LabInput({ label, unit, value, step = 0.1, min, max, onChange }: LabInputProps) {
  return (
    <label className="s3__field">
      <span className="s3__field-label">{label}</span>
      <div className="s3__input-wrap">
        <input
          type="number"
          className="s3__input"
          placeholder="—"
          value={value ?? ''}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value !== '' ? parseFloat(e.target.value) : null)}
        />
        {unit && <span className="s3__unit">{unit}</span>}
      </div>
    </label>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step3ClinicData() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step3_clinicData;
  const { tripleA, metanephrines, pocVBGA, urineSpontaneous, isComplete } = step;

  const patchStep = (patch: Partial<typeof step>) =>
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step3_clinicData: { ...step, ...patch } } });

  const patchTripleA      = (patch: Partial<TripleA>)          => patchStep({ tripleA: { ...tripleA, ...patch } });
  const patchMetanephrines= (patch: Partial<Metanephrines>)    => patchStep({ metanephrines: { ...metanephrines, ...patch } });
  const patchVBGA         = (patch: Partial<PocVBGA>)          => patchStep({ pocVBGA: { ...pocVBGA, ...patch } });
  const patchUrine        = (patch: Partial<UrineSpontaneous>) => patchStep({ urineSpontaneous: { ...urineSpontaneous, ...patch } });

  const complete = () => {
    patchStep({ isComplete: true });
    dispatch({ type: 'SET_STATUS', payload: '4_SYNTHESIS' });
  };

  // Fortschrittsanzeige: wie viele Felder sind ausgefüllt?
  const allFields = [
    ...Object.values(tripleA),
    ...Object.values(metanephrines),
    ...Object.values(pocVBGA),
    ...Object.values(urineSpontaneous),
  ];
  const filled  = allFields.filter((v) => v !== null).length;
  const total   = allFields.length;

  return (
    <div className="s3">
      <div className="view__header">
        <h1 className="view__title">Schritt 3 – Klinikdaten (Office-Tag)</h1>
        <p className="view__subtitle">
          Laborwerte des Kliniktages erfassen. Alle Werte können später in der Synthese interpretiert werden.
        </p>
      </div>

      {/* ── Karte 1: Triple-A ──────────────────────────────────────────────── */}
      <div className="s3__card">
        <div className="s3__card-header s3__card-header--tripleA">
          <div>
            <h2 className="s3__card-title">Triple-A Profil</h2>
            <p className="s3__card-sub">LC-MS/MS · Angiotensin / Aldosteron / Ratio</p>
          </div>
          <span className="s3__method-badge">LC-MS/MS</span>
        </div>
        <div className="s3__grid s3__grid--3">
          {TRIPLE_A_FIELDS.map((f) => (
            <LabInput
              key={f.key}
              label={f.label}
              unit={f.unit}
              value={tripleA[f.key]}
              step={f.step}
              min={f.min}
              max={f.max}
              onChange={(v) => patchTripleA({ [f.key]: v })}
            />
          ))}
        </div>
      </div>

      {/* ── Karte 2: Metanephrine ─────────────────────────────────────────── */}
      <div className="s3__card">
        <div className="s3__card-header s3__card-header--meta">
          <div>
            <h2 className="s3__card-title">Freie Plasma-Metanephrine</h2>
            <p className="s3__card-sub">Phäochromozytom-Screening · LC-MS/MS</p>
          </div>
          <span className="s3__method-badge s3__method-badge--meta">Phäo-Screening</span>
        </div>
        <div className="s3__grid s3__grid--3">
          {METANEPHRINE_FIELDS.map((f) => (
            <LabInput
              key={f.key}
              label={f.label}
              unit={f.unit}
              value={metanephrines[f.key]}
              step={f.step}
              min={f.min}
              onChange={(v) => patchMetanephrines({ [f.key]: v })}
            />
          ))}
        </div>
      </div>

      {/* ── Karte 3: vBGA ─────────────────────────────────────────────────── */}
      <div className="s3__card">
        <div className="s3__card-header s3__card-header--vbga">
          <div>
            <h2 className="s3__card-title">Point-of-Care vBGA</h2>
            <p className="s3__card-sub">Venöse Blutgasanalyse · Elektrolyte · Säure-Basen-Status</p>
          </div>
          <span className="s3__method-badge s3__method-badge--poc">POC</span>
        </div>
        <div className="s3__grid s3__grid--4">
          {VBGA_FIELDS.map((f) => (
            <LabInput
              key={f.key}
              label={f.label}
              unit={f.unit}
              value={pocVBGA[f.key]}
              step={f.step}
              min={f.min}
              max={f.max}
              onChange={(v) => patchVBGA({ [f.key]: v })}
            />
          ))}
        </div>
      </div>

      {/* ── Karte 4: Spontanurin ──────────────────────────────────────────── */}
      <div className="s3__card">
        <div className="s3__card-header s3__card-header--urine">
          <div>
            <h2 className="s3__card-title">Spontanurin</h2>
            <p className="s3__card-sub">Elektrolytausscheidung im Spontanurin</p>
          </div>
          <span className="s3__method-badge s3__method-badge--urine">Urin</span>
        </div>
        <div className="s3__grid s3__grid--3">
          {URINE_FIELDS.map((f) => (
            <LabInput
              key={f.key}
              label={f.label}
              unit={f.unit}
              value={urineSpontaneous[f.key]}
              step={f.step}
              min={f.min}
              onChange={(v) => patchUrine({ [f.key]: v })}
            />
          ))}
        </div>
      </div>

      {/* ── Action Bar ────────────────────────────────────────────────────── */}
      <div className="s3__action-bar">
        <div className="s3__progress">
          <div
            className="s3__progress-fill"
            style={{ width: `${(filled / total) * 100}%` }}
          />
        </div>
        <span className="s3__progress-label">{filled} / {total} Felder ausgefüllt</span>
        <div style={{ flex: 1 }} />
        {isComplete && <span className="s1__approved-badge">✓ Gespeichert</span>}
        <button className="btn btn--primary" onClick={complete} disabled={isComplete}>
          Labordaten speichern &amp; zur Synthese →
        </button>
      </div>
    </div>
  );
}
