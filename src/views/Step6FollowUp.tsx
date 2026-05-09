import { useState } from 'react';
import { useCaseContext } from '../context/CaseContext';
import type { ControlResult } from '../types/case';
import { computeFollowUpEntries, type FollowUpEntry } from '../types/reportGenerator';
import '../styles/step6.css';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function emptyResult(): ControlResult {
  return { done: false, date: '', rrSystolic: '', rrDiastolic: '', potassium: '', renin: '', notes: '' };
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function dueDate(dayOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// ─── Control Card (accordion) ─────────────────────────────────────────────────

function ControlCard({
  entry,
  result,
  onChange,
}: {
  entry: FollowUpEntry;
  result: ControlResult;
  onChange: (r: ControlResult) => void;
}) {
  const [open, setOpen] = useState(false);

  const set = (field: keyof ControlResult, val: string | boolean) =>
    onChange({ ...result, [field]: val });

  const due = dueDate(entry.dayOffset);

  return (
    <div className={`s6__card ${result.done ? 's6__card--done' : ''} ${entry.urgent ? 's6__card--urgent' : ''}`}>
      <button className="s6__card-header" onClick={() => setOpen((o) => !o)}>
        <div className="s6__card-left">
          <span className={`s6__card-dot ${result.done ? 's6__card-dot--done' : entry.urgent ? 's6__card-dot--urgent' : ''}`} />
          <div className="s6__card-info">
            <span className="s6__card-label">{entry.label}</span>
            <span className="s6__card-detail">{entry.detail}</span>
          </div>
        </div>
        <div className="s6__card-right">
          {result.done ? (
            <span className="s6__card-badge s6__card-badge--done">✓ Erledigt {result.date && `· ${result.date}`}</span>
          ) : (
            <span className={`s6__card-badge ${entry.urgent ? 's6__card-badge--urgent' : ''}`}>
              Fällig: Tag +{entry.dayOffset} · {due}
            </span>
          )}
          <span className="s6__card-chevron">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {open && (
        <div className="s6__card-body">
          <div className="s6__fields">
            <label className="s6__field">
              <span className="s6__field-label">Datum Kontrolle</span>
              <input
                type="date"
                className="s6__input"
                value={result.date}
                onChange={(e) => set('date', e.target.value)}
                max={today()}
              />
            </label>
            <label className="s6__field">
              <span className="s6__field-label">RR syst. (mmHg)</span>
              <input type="number" className="s6__input s6__input--sm" placeholder="—"
                value={result.rrSystolic} onChange={(e) => set('rrSystolic', e.target.value)} />
            </label>
            <label className="s6__field">
              <span className="s6__field-label">RR diast. (mmHg)</span>
              <input type="number" className="s6__input s6__input--sm" placeholder="—"
                value={result.rrDiastolic} onChange={(e) => set('rrDiastolic', e.target.value)} />
            </label>
            <label className="s6__field">
              <span className="s6__field-label">Kalium K⁺ (mmol/L)</span>
              <input type="number" className="s6__input s6__input--sm" placeholder="—" step={0.1}
                value={result.potassium} onChange={(e) => set('potassium', e.target.value)} />
            </label>
            <label className="s6__field">
              <span className="s6__field-label">Renin (µIU/mL)</span>
              <input type="number" className="s6__input s6__input--sm" placeholder="—" step={0.1}
                value={result.renin} onChange={(e) => set('renin', e.target.value)} />
            </label>
          </div>
          <label className="s6__field s6__field--full">
            <span className="s6__field-label">Befund / Notizen</span>
            <textarea className="s6__textarea s6__textarea--sm" rows={3} placeholder="Klinischer Befund, Dosisanpassung…"
              value={result.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
          <label className="s6__done-row">
            <input type="checkbox" checked={result.done}
              onChange={(e) => set('done', e.target.checked)} />
            <span>Kontrolltermin als erledigt markieren</span>
          </label>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function Step6FollowUp() {
  const { state, dispatch } = useCaseContext();
  const step  = state.workflow.step6_followUp;
  const step5 = state.workflow.step5_output;
  const diag  = state.workflow.step4_synthesis.selectedDiagnosis;

  const entries = computeFollowUpEntries(diag);

  const patchResult = (label: string, r: ControlResult) =>
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: {
        step6_followUp: {
          ...step,
          controlResults: { ...step.controlResults, [label]: r },
        },
      },
    });

  const patchVerlauf = (v: string) =>
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: { step6_followUp: { ...step, verlaufschronik: v } },
    });

  const save = () =>
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: { step6_followUp: { ...step, isComplete: true } },
    });

  const doneCount = entries.filter((e) => step.controlResults[e.label]?.done).length;
  const fuLocationLabel = step5.followUpLocation === 'PAVIE'
    ? 'PAVIE Clinic'
    : step5.followUpLocation === 'ZUWEISER'
    ? 'Primärer Zuweiser'
    : 'Nicht festgelegt';

  return (
    <div className="s6">
      {/* Header */}
      <div className="view__header">
        <h1 className="view__title">Schritt 6 – Follow-up Management (Verlauf)</h1>
        <div className="s6__meta-row">
          {diag && (
            <span className="s6__meta-pill">
              Diagnose: <strong>{diag}</strong>
            </span>
          )}
          <span className="s6__meta-pill">
            Follow-up via: <strong>{fuLocationLabel}</strong>
          </span>
          <span className="s6__meta-pill">
            Erledigt: <strong>{doneCount}/{entries.length}</strong>
          </span>
        </div>
      </div>

      {/* Bereich A: Anstehende Kontroll-Termine */}
      <section className="s6__section">
        <h2 className="s6__section-title">A – Anstehende Kontroll-Termine</h2>
        <p className="s6__section-hint">
          Klicken Sie auf einen Termin um die Werte einzutragen. Termine werden aus dem in Schritt 5 festgelegten Follow-up-Plan geladen.
        </p>
        <div className="s6__cards">
          {entries.map((entry) => (
            <ControlCard
              key={entry.label}
              entry={entry}
              result={step.controlResults[entry.label] ?? emptyResult()}
              onChange={(r) => patchResult(entry.label, r)}
            />
          ))}
        </div>
      </section>

      {/* Bereich B: Verlaufschronik */}
      <section className="s6__section">
        <h2 className="s6__section-title">B – Verlaufschronik</h2>
        <p className="s6__section-hint">
          Fortlaufende Dokumentation: Dosisanpassungen, klinische Ereignisse, individuelle Beobachtungen.
        </p>
        <textarea
          className="s6__verlauf-textarea"
          rows={12}
          placeholder="z.B. 15.06.2025: Spironolacton auf 50 mg erhöht wegen persistierender Hypokaliämie (K⁺ 3.1). RR gut eingestellt 128/80 mmHg."
          value={step.verlaufschronik}
          onChange={(e) => patchVerlauf(e.target.value)}
        />
      </section>

      {/* Action Bar */}
      <div className="s6__action-bar">
        {step.isComplete && <span className="s1__approved-badge">✓ Verlauf gespeichert</span>}
        <div style={{ flex: 1 }} />
        <button
          className="btn btn--primary"
          onClick={save}
          disabled={step.isComplete}
        >
          Verlauf speichern
        </button>
      </div>
    </div>
  );
}
