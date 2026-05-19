import { useCaseContext } from '../context/CaseContext';
import type { DiagnosisOption } from '../types/case';
import { computeFlags, LAB_CUTOFFS } from '../types/clinicalLogic';
import type { ClinicalFlag } from '../types/clinicalLogic';
import { CLASS_COLORS } from '../data/medications';
import '../styles/step4.css';

// ─── Diagnose-Optionen ────────────────────────────────────────────────────────

const DIAGNOSIS_OPTIONS: { id: DiagnosisOption; label: string; sub: string; color: string }[] = [
  { id: 'PA',            label: 'Primärer Hyperaldosteronismus',    sub: 'PA bestätigt',                   color: '#b91c1c' },
  { id: 'NAST',          label: 'Nierenarterienstenose',            sub: 'Sekundärer Hyperaldo / NAST',    color: '#c2410c' },
  { id: 'LREH_CUSHING',  label: 'LR-EH / Cushing / Andere',        sub: 'Low-Renin essentielle Hypertonie', color: '#b45309' },
  { id: 'PHAEO',         label: 'Phäochromozytom',                  sub: 'Katecholamin-Exzess bestätigt',  color: '#7e22ce' },
  { id: 'ESSENTIAL_HTN', label: 'Essentielle Hypertonie',           sub: 'Keine sekundäre Ursache',        color: '#1d4ed8' },
  { id: 'INCONCLUSIVE',  label: 'Nicht konklusiv',                  sub: 'Weitere Diagnostik erforderlich',color: '#475569' },
];

// ─── Severity → CSS-Klasse ────────────────────────────────────────────────────

const FLAG_CLASSES: Record<ClinicalFlag['severity'], string> = {
  red:    's4__flag--red',
  orange: 's4__flag--orange',
  yellow: 's4__flag--yellow',
  info:   's4__flag--info',
};

const FLAG_ICONS: Record<ClinicalFlag['severity'], string> = {
  red:    '🚨',
  orange: '⚠️',
  yellow: 'ℹ️',
  info:   '💡',
};

// ─── Kleine Hilfsfunktionen ───────────────────────────────────────────────────

function Val({ v, unit }: { v: number | null; unit?: string }) {
  if (v === null) return <span className="s4__val s4__val--missing">—</span>;
  return <span className="s4__val">{v}{unit ? ` ${unit}` : ''}</span>;
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return <h2 className="s4__section-header">{children}</h2>;
}

// ─── Bereich A: Datenspiegel ──────────────────────────────────────────────────

function DataMirror() {
  const { state } = useCaseContext();
  const s2 = state.workflow.step2_patientPrep;
  const s3 = state.workflow.step3_clinicData;
  const patient = state.workflow.step0_patientRegistration.patientInfo;

  const raasBlocker = s2.medications.filter((m) =>
    ['ACE-Hemmer', 'AT1-Antagonist', 'MRA'].includes(m.drugClass)
  );

  return (
    <div className="s4__mirror">
      <SectionHeader>A — Klinischer Datenspiegel</SectionHeader>

      <div className="s4__mirror-grid">

        {/* Patient */}
        <div className="s4__mirror-card">
          <span className="s4__mirror-card-label">Patient</span>
          <span className="s4__mirror-card-value">
            {patient.name || '—'}
            {patient.age ? `, ${patient.age} J.` : ''}
            {patient.gender ? ` · ${patient.gender}` : ''}
          </span>
        </div>

        {/* ABPM */}
        <div className="s4__mirror-card">
          <span className="s4__mirror-card-label">24h-RR (Tag / Nacht)</span>
          <span className="s4__mirror-card-value">
            <Val v={s2.abpm24h.daySystolic} />/<Val v={s2.abpm24h.dayDiastolic} unit="mmHg" />
            {' · '}
            <Val v={s2.abpm24h.nightSystolic} />/<Val v={s2.abpm24h.nightDiastolic} unit="mmHg" />
          </span>
          <span className="s4__mirror-card-sub">Dipping: {s2.abpm24h.dippingStatus}</span>
        </div>

        {/* RAAS-Blocker */}
        <div className="s4__mirror-card s4__mirror-card--wide">
          <span className="s4__mirror-card-label">RAAS-Blocker ({raasBlocker.length})</span>
          {raasBlocker.length > 0 ? (
            <div className="s4__med-list">
              {raasBlocker.map((m) => {
                const color = CLASS_COLORS[m.drugClass] ?? { bg: '#f1f5f9', text: '#475569' };
                return (
                  <span key={m.id} className="s4__med-pill" style={{ background: color.bg, color: color.text }}>
                    {m.name} {m.dosageMg}mg · {m.frequency}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="s4__val s4__val--missing">Keine RAAS-Blocker erfasst</span>
          )}
        </div>

        {/* Triple-A */}
        <div className="s4__mirror-card s4__mirror-card--wide">
          <span className="s4__mirror-card-label">Triple-A Profil (LC-MS/MS)</span>
          <div className="s4__lab-row">
            {[
              { k: 'Aldo MS',   v: s3.tripleA.aldosteronMS,  u: 'pmol/L', cut: LAB_CUTOFFS.ALDO_CONFIRMATION },
              { k: 'AA2-R',     v: s3.tripleA.aa2R,           u: '',       cut: LAB_CUTOFFS.AA2R_SCREENING },
              { k: 'PRA-S',     v: s3.tripleA.praS,           u: 'pmol/L/pmol/L', cut: null },
              { k: 'ACE-S',     v: s3.tripleA.aceS,           u: '',       cut: null },
              { k: 'Angio I',   v: s3.tripleA.angiotensin1,   u: 'pmol/L', cut: null },
              { k: 'Angio II',  v: s3.tripleA.angiotensin2,   u: 'pmol/L', cut: null },
            ].map(({ k, v, u, cut }) => {
              const flag = cut !== null && v !== null && v >= cut;
              return (
                <div key={k} className={`s4__lab-item${flag ? ' s4__lab-item--flag' : ''}`}>
                  <span className="s4__lab-key">{k}</span>
                  <span className="s4__lab-val">{v !== null ? `${v} ${u}`.trim() : '—'}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Metanephrine */}
        <div className="s4__mirror-card">
          <span className="s4__mirror-card-label">Plasma-Metanephrine</span>
          <div className="s4__lab-row">
            {[
              { k: 'Metanephrin',    v: s3.metanephrines.metanephrine,    uln: LAB_CUTOFFS.METANEPHRINE_ULN },
              { k: 'Normetanephrin', v: s3.metanephrines.normetanephrine, uln: LAB_CUTOFFS.NORMETANEPHRINE_ULN },
            ].map(({ k, v, uln }) => {
              const ratio = v !== null ? v / uln : 0;
              const flag = ratio > 2;
              return (
                <div key={k} className={`s4__lab-item${flag ? ' s4__lab-item--flag' : ''}`}>
                  <span className="s4__lab-key">{k}</span>
                  <span className="s4__lab-val">
                    {v !== null ? `${v} pg/mL` : '—'}
                    {v !== null && <span className="s4__lab-ratio"> ({ratio.toFixed(1)}× ULN)</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* vBGA */}
        <div className="s4__mirror-card">
          <span className="s4__mirror-card-label">vBGA (POC)</span>
          <div className="s4__lab-row">
            {[
              { k: 'pH',   v: s3.pocVBGA.ph,        u: '' },
              { k: 'K⁺',   v: s3.pocVBGA.potassium, u: 'mmol/L' },
              { k: 'Na⁺',  v: s3.pocVBGA.sodium,    u: 'mmol/L' },
              { k: 'HCO₃', v: s3.pocVBGA.hco3,      u: 'mmol/L' },
              { k: 'BE',   v: s3.pocVBGA.baseExcess, u: 'mmol/L' },
            ].map(({ k, v, u }) => (
              <div key={k} className="s4__lab-item">
                <span className="s4__lab-key">{k}</span>
                <span className="s4__lab-val">{v !== null ? `${v} ${u}`.trim() : '—'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Harn-Elektrolyte */}
        <div className="s4__mirror-card">
          <span className="s4__mirror-card-label">Harn-Elektrolyte (Spontanurin)</span>
          <div className="s4__lab-row">
            {(() => {
              const uNa = s3.urineSpontaneous.sodium;
              const uK  = s3.urineSpontaneous.potassium;
              const uCl = s3.urineSpontaneous.chloride;
              const naKRatio = uNa !== null && uK !== null && uK > 0
                ? (uNa / uK)
                : null;
              const ratioFlag = naKRatio !== null && naKRatio < LAB_CUTOFFS.URINE_NA_K_RATIO_MINC;
              const kFlag = uK !== null && (s3.pocVBGA.potassium ?? 5) < 3.5 && uK >= 30;

              return [
                { k: 'Na⁺',       v: uNa, u: 'mmol/L', flag: false },
                { k: 'K⁺',        v: uK,  u: 'mmol/L', flag: kFlag },
                { k: 'Cl⁻',       v: uCl, u: 'mmol/L', flag: false },
                { k: 'Na⁺/K⁺',    v: naKRatio !== null ? parseFloat(naKRatio.toFixed(2)) : null, u: '', flag: ratioFlag },
              ].map(({ k, v, u, flag }) => (
                <div key={k} className={`s4__lab-item${flag ? ' s4__lab-item--flag' : ''}`}>
                  <span className="s4__lab-key">{k}</span>
                  <span className="s4__lab-val">{v !== null ? `${v}${u ? ` ${u}` : ''}` : '—'}</span>
                </div>
              ));
            })()}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── Bereich B: Logic Engine ──────────────────────────────────────────────────

function LogicEngine() {
  const { state } = useCaseContext();
  const hasDiabetes = state.workflow.step2_patientPrep.comorbidities.metabolic.diabetes.type !== null;
  const flags = computeFlags(state.workflow.step3_clinicData, { hasDiabetes });

  const hasData =
    state.workflow.step3_clinicData.tripleA.aa2R !== null ||
    state.workflow.step3_clinicData.tripleA.praS !== null;

  return (
    <div className="s4__engine">
      <SectionHeader>B — Clinical Logic Engine</SectionHeader>

      {!hasData && (
        <div className="s4__engine-empty">
          Keine Triple-A Laborwerte aus Schritt 3 vorhanden. Bitte zuerst Schritt 3 abschließen.
        </div>
      )}

      {hasData && flags.length === 0 && (
        <div className="s4__flag s4__flag--info">
          <span className="s4__flag-icon">✅</span>
          <div>
            <strong>Kein klinischer Alarm</strong>
            <p>Die verfügbaren Laborwerte erfüllen keine der definierten Alarm-Kriterien.</p>
          </div>
        </div>
      )}

      {flags.map((flag) => (
        <div key={flag.id} className={`s4__flag ${FLAG_CLASSES[flag.severity]}`}>
          <span className="s4__flag-icon">{FLAG_ICONS[flag.severity]}</span>
          <div>
            <strong className="s4__flag-title">{flag.title}</strong>
            <p className="s4__flag-text">{flag.text}</p>
          </div>
        </div>
      ))}

      {/* Cutoff-Referenz */}
      <details className="s4__cutoff-ref">
        <summary>Grenzwert-Referenz anzeigen</summary>
        <div className="s4__cutoff-grid">
          {Object.entries(LAB_CUTOFFS).map(([k, v]) => (
            <div key={k} className="s4__cutoff-item">
              <span className="s4__cutoff-key">{k.replace(/_/g, ' ')}</span>
              <span className="s4__cutoff-val">{v}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

// ─── Bereich C: Diagnostische Entscheidung ────────────────────────────────────

function DiagnosticDecision() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step4_synthesis;

  const patch = (p: Partial<typeof step>) =>
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step4_synthesis: { ...step, ...p } } });

  return (
    <div className="s4__decision">
      <SectionHeader>C — Diagnostische Entscheidung</SectionHeader>

      <div className="s4__diagnosis-grid">
        {DIAGNOSIS_OPTIONS.map((opt) => {
          const active = step.selectedDiagnosis === opt.id;
          return (
            <button
              key={opt.id}
              className={`s4__diag-btn${active ? ' s4__diag-btn--active' : ''}`}
              style={active ? { borderColor: opt.color, background: `${opt.color}10` } : {}}
              onClick={() => patch({ selectedDiagnosis: active ? null : opt.id })}
            >
              {active && (
                <span className="s4__diag-check" style={{ background: opt.color }}>✓</span>
              )}
              <span className="s4__diag-label">{opt.label}</span>
              <span className="s4__diag-sub">{opt.sub}</span>
            </button>
          );
        })}
      </div>

      <label className="s4__notes-label">
        Klinische Begründung / Synthese
        <textarea
          className="s4__notes"
          placeholder="Klinische Überlegungen, Abweichungen vom Regelwerk, Therapieempfehlung…"
          value={step.doctorNotes}
          onChange={(e) => patch({ doctorNotes: e.target.value })}
          rows={5}
        />
      </label>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step4Synthesis() {
  const { state, dispatch } = useCaseContext();
  const step = state.workflow.step4_synthesis;

  const complete = () => {
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step4_synthesis: { ...step, isComplete: true } } });
    dispatch({ type: 'SET_STATUS', payload: '5_OUTPUT' });
  };

  return (
    <div className="s4">
      <div className="view__header">
        <h1 className="view__title">Schritt 4 – Ärztliche Synthese</h1>
        <p className="view__subtitle">
          Automatisierte klinische Analyse auf Basis der Labor- und Messwerte. Diagnostische Entscheidung durch den behandelnden Arzt.
        </p>
      </div>

      <DataMirror />
      <LogicEngine />
      <DiagnosticDecision />

      <div className="s4__action-bar">
        {step.isComplete && <span className="s1__approved-badge">✓ Synthese abgeschlossen</span>}
        <div className="s4__action-bar-status">
          {step.selectedDiagnosis
            ? <span className="s4__selected-diag">Diagnose: <strong>{DIAGNOSIS_OPTIONS.find(d => d.id === step.selectedDiagnosis)?.label}</strong></span>
            : <span className="s4__no-diag">Noch keine Diagnose gewählt</span>
          }
        </div>
        <div style={{ flex: 1 }} />
        <button
          className="btn btn--primary"
          onClick={complete}
          disabled={step.isComplete || !step.selectedDiagnosis}
          title={!step.selectedDiagnosis ? 'Bitte zuerst eine Diagnose auswählen' : ''}
        >
          Synthese abschließen →
        </button>
      </div>
    </div>
  );
}
