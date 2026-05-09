import { useEffect, useId, useRef, useState } from 'react';
import { useCaseContext } from '../context/CaseContext';
import type { CtFinding, FinalMedication, FollowUpLocation } from '../types/case';
import {
  computePaSubtype, computeFollowUpEntries, computeFollowUpText,
  generateReport, type FollowUpEntry,
} from '../types/reportGenerator';
import { exportToWord } from '../utils/wordExport';
import { MEDICATION_DB, CLASS_COLORS } from '../data/medications';
import '../styles/step5.css';

// ─── Kleine Hilfbausteine ─────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="s5__section-title">{children}</h3>;
}

function ClassBadge({ cls }: { cls: string }) {
  const c = CLASS_COLORS[cls] ?? { bg: '#f1f5f9', text: '#475569' };
  return <span className="s5__class-badge" style={{ background: c.bg, color: c.text }}>{cls}</span>;
}

// ─── PA-Subtyp-Rechner ────────────────────────────────────────────────────────

function PaSubtypeCalculator({ step, patch }: {
  step: ReturnType<typeof useCaseContext>['state']['workflow']['step5_output'];
  patch: (p: Partial<typeof step>) => void;
}) {
  const { state } = useCaseContext();
  const score = computePaSubtype(state, step.ctFinding, step.oxocortisol);
  const isAPA = score.probabilityAPA >= 60;

  return (
    <div className="s5__calculator">
      <SectionTitle>PA-Subtyp-Rechner (SPAIN-ALDO)</SectionTitle>
      <div className="s5__calc-inputs">
        <label className="s5__calc-field">
          <span className="s5__calc-label">CT Nebennieren</span>
          <select className="s5__select" value={step.ctFinding}
            onChange={(e) => patch({ ctFinding: e.target.value as CtFinding })}>
            <option value="">— ausstehend —</option>
            <option value="Unauffällig/Bilateral">Unauffällig / Bilateral</option>
            <option value="Adenom >10mm">Adenom &gt; 10 mm</option>
          </select>
        </label>
        <label className="s5__calc-field">
          <span className="s5__calc-label">18-Oxocortisol (ng/dL) <span className="s5__optional">optional</span></span>
          <input type="number" className="s5__number-input" placeholder="—" min={0} step={0.1}
            value={step.oxocortisol ?? ''}
            onChange={(e) => patch({ oxocortisol: e.target.value ? parseFloat(e.target.value) : null })} />
        </label>
        <div className="s5__calc-auto-vals">
          {[
            { k: 'Alter',      v: `${state.workflow.step0_patientRegistration.patientInfo.age ?? '—'} J.` },
            { k: 'RR syst.',   v: `${state.workflow.step2_patientPrep.abpm24h.daySystolic ?? '—'} mmHg` },
            { k: 'K⁺',        v: `${state.workflow.step3_clinicData.pocVBGA.potassium ?? '—'} mmol/L` },
            { k: 'Aldo MS',    v: `${state.workflow.step3_clinicData.tripleA.aldosteronMS ?? '—'} pmol/L` },
            { k: 'AA2-R',      v: `${state.workflow.step3_clinicData.tripleA.aa2R ?? '—'}` },
            { k: 'PRA-S',      v: `${state.workflow.step3_clinicData.tripleA.praS ?? '—'}` },
          ].map(({ k, v }) => (
            <div key={k} className="s5__auto-val">
              <span className="s5__auto-val-key">{k}</span>
              <span className="s5__auto-val-v">{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`s5__calc-result ${isAPA ? 's5__calc-result--apa' : 's5__calc-result--bpa'}`}>
        <div className="s5__calc-bars">
          {[
            { label: 'BPA (Hyperplasie)', pct: score.probabilityBPA, cls: 's5__calc-bar--bpa' },
            { label: 'APA (Adenom)',       pct: score.probabilityAPA, cls: 's5__calc-bar--apa' },
          ].map(({ label, pct, cls }) => (
            <div key={label} className="s5__calc-bar-wrap">
              <span className="s5__calc-bar-label">{label}</span>
              <div className="s5__calc-bar-track">
                <div className={`s5__calc-bar ${cls}`} style={{ width: `${pct}%` }} />
              </div>
              <span className="s5__calc-bar-pct">{pct}%</span>
            </div>
          ))}
        </div>
        <div className="s5__calc-rec">
          <span className="s5__calc-rec-icon">{isAPA ? '🔬' : '💊'}</span>
          <strong>{score.recommendation}</strong>
        </div>
      </div>
    </div>
  );
}

// ─── Finale Medikation (Combobox) ─────────────────────────────────────────────

function FinalMedicationSection({ meds, onChange }: {
  meds: FinalMedication[];
  onChange: (m: FinalMedication[]) => void;
}) {
  const [query, setQuery]   = useState('');
  const [sugg, setSugg]     = useState<typeof MEDICATION_DB>([]);
  const [show, setShow]     = useState(false);
  const [edit, setEdit]     = useState<{ name: string; dosage: string; frequency: string } | null>(null);
  const idPfx               = useId();
  const ref                 = useRef<HTMLDivElement>(null);

  const handleQuery = (v: string) => {
    setQuery(v);
    if (!v) { setSugg([]); setShow(false); setEdit(null); return; }
    const q = v.toLowerCase();
    setSugg(MEDICATION_DB.filter((m) => m.name.toLowerCase().includes(q) || m.drugClass.toLowerCase().includes(q)));
    setShow(true);
  };

  const selectSugg = (tpl: typeof MEDICATION_DB[0]) => {
    setEdit({ name: tpl.name, dosage: `${tpl.defaultMg} mg`, frequency: '1-0-0' });
    setQuery(tpl.name); setShow(false);
  };

  const addMed = () => {
    if (!edit) return;
    onChange([...meds, { name: edit.name, dosage: edit.dosage, frequency: edit.frequency }]);
    setQuery(''); setEdit(null);
  };

  return (
    <div>
      <SectionTitle>Therapieempfehlung (Final)</SectionTitle>
      <div className="s5__combo-wrap" ref={ref}>
        <div className="s5__combo-field">
          <input type="text" className="s5__combo-input" placeholder="Medikament suchen…"
            value={query} autoComplete="off"
            onChange={(e) => handleQuery(e.target.value)}
            onFocus={() => query && setShow(true)}
            onBlur={() => setTimeout(() => setShow(false), 150)} />
          {show && sugg.length > 0 && (
            <ul className="s5__suggestions">
              {sugg.map((m) => (
                <li key={m.name} className="s5__suggestion-item" onMouseDown={() => selectSugg(m)}>
                  <span className="s5__sugg-name">{m.name}</span>
                  <ClassBadge cls={m.drugClass} />
                  <span className="s5__sugg-default">{m.defaultMg} mg</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {edit && (
          <div className="s5__edit-row">
            <ClassBadge cls={MEDICATION_DB.find((m) => m.name === edit.name)?.drugClass ?? ''} />
            <label className="s5__edit-label">
              Dosis
              <input type="text" className="s5__edit-input" value={edit.dosage}
                placeholder="z.B. 5 mg"
                onChange={(e) => setEdit({ ...edit, dosage: e.target.value })} />
            </label>
            <label className="s5__edit-label">
              Frequenz
              <select className="s5__edit-input" value={edit.frequency}
                onChange={(e) => setEdit({ ...edit, frequency: e.target.value })}>
                {['1-0-0','0-1-0','0-0-1','1-0-1','1-1-0','0-1-1','1-1-1'].map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <button className="btn btn--primary" onClick={addMed}>+ Hinzufügen</button>
          </div>
        )}
      </div>

      {meds.length > 0 ? (
        <table className="s5__med-table">
          <thead><tr><th>Medikament</th><th>Dosis</th><th>Frequenz</th><th /></tr></thead>
          <tbody>
            {meds.map((m, i) => (
              <tr key={`${idPfx}-${i}`}>
                <td className="s5__med-name">{m.name}</td>
                <td className="s5__med-dose">{m.dosage}</td>
                <td className="s5__med-freq">{m.frequency}</td>
                <td><button className="s5__del-btn" onClick={() => onChange(meds.filter((_, j) => j !== i))}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="s5__empty">Noch keine Medikamente erfasst.</p>
      )}
    </div>
  );
}

// ─── Follow-up Timeline ───────────────────────────────────────────────────────

function FollowUpTimeline({ entries }: { entries: FollowUpEntry[] }) {
  const today = new Date();
  return (
    <ol className="s5__timeline-list">
      {entries.map((e) => {
        const due = new Date(today);
        due.setDate(due.getDate() + e.dayOffset);
        const dueStr = due.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
        return (
          <li key={e.label} className={`s5__timeline-item${e.urgent ? ' s5__timeline-item--urgent' : ''}`}>
            <div className="s5__timeline-dot" />
            <div className="s5__timeline-content">
              <div className="s5__timeline-header">
                <span className="s5__timeline-label">{e.label}</span>
                <span className="s5__timeline-date">+{e.dayOffset} Tage · {dueStr}</span>
              </div>
              <span className="s5__timeline-detail">{e.detail}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step5Output() {
  const { state, dispatch } = useCaseContext();
  const step  = state.workflow.step5_output;
  const diag  = state.workflow.step4_synthesis.selectedDiagnosis;
  const [exporting, setExporting] = useState(false);

  const patch = (p: Partial<typeof step>) =>
    dispatch({ type: 'UPDATE_WORKFLOW', payload: { step5_output: { ...step, ...p } } });

  const paScore = diag === 'PA'
    ? computePaSubtype(state, step.ctFinding, step.oxocortisol)
    : null;

  const followUpEntries = computeFollowUpEntries(diag);

  // Auto-generate report + pre-fill progress notes on key changes
  useEffect(() => {
    if (step.isComplete) return;
    const rec  = paScore?.recommendation ?? '';
    const text = generateReport(state, rec, step.ownClinicFollowUp, step.followUpLocation, step.finalMedication, step.progressNotes);
    const notes = step.progressNotes || computeFollowUpText(diag);
    const needsUpdate = text !== step.generatedReport || (!step.progressNotes && notes);
    if (needsUpdate) patch({ generatedReport: text, paSubtypeScore: paScore, progressNotes: notes });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diag, step.ctFinding, step.oxocortisol, step.ownClinicFollowUp, step.followUpLocation, step.finalMedication]);

  // Re-generate report when medication or notes change
  const regenerate = () => {
    const rec = paScore?.recommendation ?? '';
    patch({ generatedReport: generateReport(state, rec, step.ownClinicFollowUp, step.followUpLocation, step.finalMedication, step.progressNotes) });
  };

  const handleExportAndContinue = async () => {
    setExporting(true);
    try {
      await exportToWord(state, step.generatedReport, step.finalMedication, step.progressNotes, step.followUpLocation);
      patch({ isComplete: true });
      dispatch({ type: 'SET_STATUS', payload: '6_FOLLOWUP' });
    } finally {
      setExporting(false);
    }
  };

  const diagLabels: Record<string, string> = {
    PA: 'Primärer Hyperaldosteronismus', NAST: 'Nierenarterienstenose',
    LREH_CUSHING: 'LR-EH / Cushing / DD', PHAEO: 'Phäochromozytom',
    ESSENTIAL_HTN: 'Essentielle Hypertonie', INCONCLUSIVE: 'Nicht konklusiv',
  };

  return (
    <div className="s5">
      {/* Header */}
      <div className="view__header">
        <h1 className="view__title">Schritt 5 – Arztbrief & Follow-up Strategie</h1>
        {diag && <p className="s5__diag-pill">Diagnose: <strong>{diagLabels[diag] ?? diag}</strong></p>}
      </div>

      {/* PA-Rechner (nur bei PA) */}
      {diag === 'PA' && <PaSubtypeCalculator step={step} patch={patch} />}

      {/* 2-Spalten-Hauptbereich */}
      <div className="s5__two-col">

        {/* ── Linke Spalte: Eingaben ─────────────────────────────────────── */}
        <div className="s5__left">

          {/* Essentielle HTN Option */}
          {diag === 'ESSENTIAL_HTN' && (
            <div className="s5__card">
              <label className="s5__check-row">
                <input type="checkbox" checked={step.ownClinicFollowUp}
                  onChange={(e) => patch({ ownClinicFollowUp: e.target.checked })} />
                <span>Patient in eigener Hypertonie-Klinik (Stufe 2) weiterbetreuen</span>
              </label>
            </div>
          )}

          {/* Finale Medikation */}
          <div className="s5__card">
            <FinalMedicationSection meds={step.finalMedication} onChange={(m) => patch({ finalMedication: m })} />
          </div>

          {/* Follow-up Timeline + location selection */}
          <div className="s5__card">
            <SectionTitle>Follow-up Plan</SectionTitle>
            <FollowUpTimeline entries={followUpEntries} />
            <div className="s5__fu-location">
              <p className="s5__fu-location-label">Follow-up Betreuung <span className="s5__required">*</span></p>
              {([
                { val: 'PAVIE',    label: 'Nach Rücksprache mit dem Patienten erfolgt dieses Follow-up über PAVIE' },
                { val: 'ZUWEISER', label: 'Nach Rücksprache mit dem Patienten erfolgt dieses Follow-up über den Zuweiser' },
              ] as { val: FollowUpLocation; label: string }[]).map(({ val, label }) => (
                <label key={val!} className="s5__fu-radio-row">
                  <input
                    type="radio"
                    name="followUpLocation"
                    value={val!}
                    checked={step.followUpLocation === val}
                    onChange={() => patch({ followUpLocation: val })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Geplante Kontrollen in PAVIE */}
          <div className="s5__card">
            <SectionTitle>Geplante Kontrollen in PAVIE</SectionTitle>
            <p className="s5__hint">Vorbelegt mit Standard-Terminen. Jederzeit anpassbar.</p>
            <textarea
              className="s5__notes"
              value={step.progressNotes}
              onChange={(e) => patch({ progressNotes: e.target.value })}
              rows={8}
              placeholder="Geplante Kontrollen, individuelle Anpassungen…"
            />
          </div>

        </div>

        {/* ── Rechte Spalte: Live-Vorschau ──────────────────────────────── */}
        <div className="s5__right">
          <div className="s5__preview-header">
            <span className="s5__preview-title">Arztbrief – Live-Vorschau</span>
            <button className="s5__regenerate-btn" onClick={regenerate} title="Neu generieren">↺ Aktualisieren</button>
          </div>
          <div className="s5__paper">
            <textarea
              className="s5__report-textarea"
              value={step.generatedReport}
              onChange={(e) => patch({ generatedReport: e.target.value })}
              spellCheck
              placeholder="Bericht wird automatisch generiert…"
            />
          </div>
        </div>

      </div>

      {/* Action Bar */}
      <div className="s5__action-bar">
        {step.isComplete && <span className="s1__approved-badge">✓ Brief exportiert</span>}
        <div style={{ flex: 1 }} />
        {!step.followUpLocation && (
          <span className="s5__fu-warning">Bitte Follow-up Betreuung auswählen</span>
        )}
        <button
          className="btn btn--primary s5__export-continue-btn"
          onClick={handleExportAndContinue}
          disabled={!step.generatedReport || !step.followUpLocation || exporting}
        >
          {exporting ? '⏳ Exportiert…' : '⬇ Brief exportieren & Zu Schritt 6 (Verlauf) →'}
        </button>
      </div>
    </div>
  );
}
