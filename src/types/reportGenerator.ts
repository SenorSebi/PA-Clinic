import type { PatientCase, PaSubtypeScore, CtFinding, FinalMedication, FollowUpLocation } from './case';

// ─── PA-Subtyp-Score ──────────────────────────────────────────────────────────

export function computePaSubtype(
  patientCase: PatientCase,
  ctFinding: CtFinding,
  oxocortisol: number | null,
): PaSubtypeScore {
  const age    = patientCase.workflow.step0_patientRegistration.patientInfo.age ?? 60;
  const abpm   = patientCase.workflow.step2_patientPrep.abpm24h;
  const lab    = patientCase.workflow.step3_clinicData;
  const rrSyst = abpm.daySystolic ?? 0;
  const k      = lab.pocVBGA.potassium ?? 4.0;
  const aldo   = lab.tripleA.aldosteronMS ?? 0;
  const praS   = lab.tripleA.praS ?? 999;
  const aa2r   = lab.tripleA.aa2R ?? 0;

  let bpa = 0;
  if (k > 3.5)                              bpa += 2;
  if (aldo < 290)                           bpa += 2;
  if (aa2r < 3.9)                           bpa += 1;
  if (ctFinding === 'Unauffällig/Bilateral') bpa += 2;
  if (age > 50)                             bpa += 2;
  if (rrSyst < 140)                         bpa += 1;

  let apa = 0;
  if (k <= 3.5)                             apa += 2;
  if (aldo >= 388)                          apa += 2;
  if (praS < 200)                           apa += 1;
  if (aa2r > 6.6)                           apa += 2;
  if (age < 50)                             apa += 2;
  if (rrSyst > 160)                         apa += 1;
  if (ctFinding === 'Adenom >10mm')         apa += 3;
  if (oxocortisol !== null) {
    if (oxocortisol > 6.1)                  apa += 4;
    else if (oxocortisol > 4.7)             apa += 2;
  }

  const total  = (bpa + apa) || 1;
  const probBPA = Math.round((bpa / total) * 100);
  const probAPA = 100 - probBPA;
  const recommendation = probAPA >= 60
    ? 'Indikation für Pentixafor-PET/CT & AVS (APA wahrscheinlich)'
    : 'Direktstart MRA-Therapie (BPA wahrscheinlich)';

  return { probabilityBPA: probBPA, probabilityAPA: probAPA, recommendation };
}

// ─── Follow-up Einträge ───────────────────────────────────────────────────────

export interface FollowUpEntry {
  dayOffset: number;
  label: string;
  detail: string;
  urgent: boolean;
}

function paFollowUp(): FollowUpEntry[] {
  return [
    { dayOffset: 10,  label: 'Kalium-Kontrolle',                  detail: 'Elektrolyte (K⁺)',                              urgent: true  },
    { dayOffset: 28,  label: 'Labor-Kontrolle',                   detail: 'K⁺ + Renin (Ziel: Wiederanstieg)',              urgent: true  },
    { dayOffset: 90,  label: 'Vierteljahres-Ko',                  detail: 'K⁺ + Blutdruck beim Zuweiser',                  urgent: false },
    { dayOffset: 180, label: 'Halbjahres-Ko',                     detail: 'K⁺, Renin, RR beim Zuweiser',                  urgent: false },
    { dayOffset: 365, label: 'Jahreskontrolle Endokrinologie',    detail: 'Vollständige Verlaufskontrolle PHA',            urgent: false },
  ];
}
function nastFollowUp(): FollowUpEntry[] {
  return [
    { dayOffset: 7,  label: 'Nierenarterien-Duplex',              detail: 'Überweisung Angiologie / Bildgebung',           urgent: true  },
    { dayOffset: 14, label: 'Krea + Kalium Kontrolle',            detail: 'Besonders bei RAAS-Start',                      urgent: true  },
    { dayOffset: 90, label: 'Blutdruck-Kontrolle',                detail: 'Ziel RR < 130/80 mmHg',                        urgent: false },
  ];
}
function phaeoFollowUp(): FollowUpEntry[] {
  return [
    { dayOffset: 3,  label: '🚨 Endokrinologie-Überweisung',      detail: 'Dringend: Alpha-Blockade + Bildgebung',         urgent: true  },
    { dayOffset: 7,  label: 'CT Abdomen/Thorax',                  detail: 'Ausschluss Raumforderung NNM/Paragangliom',     urgent: true  },
    { dayOffset: 14, label: 'Genetik-Beratung',                   detail: 'Hereditäres Phäo-Syndrom ausschließen',        urgent: false },
  ];
}
function essentialFollowUp(): FollowUpEntry[] {
  return [
    { dayOffset: 42,  label: 'BP-Kontrolle',                     detail: 'RR-Zielkontrolle unter optimierter Therapie',   urgent: false },
    { dayOffset: 180, label: 'Kardiometabolisches Screening',    detail: 'Lipide, HbA1c, EKG',                           urgent: false },
    { dayOffset: 365, label: 'Jahreskontrolle',                  detail: 'Organkomplikationen, Compliance',               urgent: false },
  ];
}

export function computeFollowUpEntries(diagnosis: string | null): FollowUpEntry[] {
  switch (diagnosis) {
    case 'PA':            return paFollowUp();
    case 'NAST':          return nastFollowUp();
    case 'PHAEO':         return phaeoFollowUp();
    case 'ESSENTIAL_HTN': return essentialFollowUp();
    default: return [{ dayOffset: 30, label: 'Rücksprache', detail: 'Befundbesprechung + Planung', urgent: false }];
  }
}

// ─── Follow-up als Freitext-Initialwert ──────────────────────────────────────

export function computeFollowUpText(diagnosis: string | null): string {
  const entries = computeFollowUpEntries(diagnosis);
  const today   = new Date();
  return entries.map((e) => {
    const due = new Date(today);
    due.setDate(due.getDate() + e.dayOffset);
    const dueStr = due.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `Tag +${e.dayOffset} (${dueStr}): ${e.label} – ${e.detail}`;
  }).join('\n');
}

// ─── Medikamenten-Tabelle als Text ────────────────────────────────────────────

function medTable(meds: FinalMedication[]): string {
  if (!meds.length) return '  (keine Medikamente erfasst)';
  const rows = meds.map((m) => `  • ${m.name}  ${m.dosage}  ${m.frequency}`);
  return rows.join('\n');
}

// ─── Report Generator (5-Abschnitt-Struktur) ─────────────────────────────────

export function generateReport(
  patientCase: PatientCase,
  paRec: string,
  ownClinic: boolean,
  followUpLocation: FollowUpLocation,
  finalMedication: FinalMedication[],
  progressNotes: string,
): string {
  const diag     = patientCase.workflow.step4_synthesis.selectedDiagnosis;
  const patient  = patientCase.workflow.step0_patientRegistration.patientInfo;
  const s2       = patientCase.workflow.step2_patientPrep;
  const s3       = patientCase.workflow.step3_clinicData;
  const notes    = patientCase.workflow.step4_synthesis.doctorNotes;
  const dateStr  = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const patientLine = [patient.name, patient.age ? `${patient.age} J.` : '', patient.gender]
    .filter(Boolean).join(', ');

  const hasRaas      = s2.medications.some((m) => ['ACE-Hemmer', 'AT1-Antagonist', 'MRA'].includes(m.drugClass));
  const hasStableCKD = s2.comorbidities.renal.active;
  const hasDiabetes  = s2.comorbidities.metabolic.diabetes.type !== null;
  const hasHypoK     = (s3.pocVBGA.potassium ?? 5) < 3.5;
  const hasAlkalosis = (s3.pocVBGA.hco3 ?? 24) > 26 || (s3.pocVBGA.baseExcess ?? 0) > 2;
  const hasHyperK    = (s3.pocVBGA.potassium ?? 3) > 5.0;
  const hasAcidosis  = (s3.pocVBGA.hco3 ?? 24) < 22 || (s3.pocVBGA.baseExcess ?? 0) < -2;

  // ── A: Kopfdaten ──────────────────────────────────────────────────────────
  const sectionA =
`──────────────────────────────────────────────────────
PHA FAST-TRACK CLINIC – KLINISCHER BERICHT
──────────────────────────────────────────────────────
Datum:    ${dateStr}
Patient:  ${patientLine}
`;

  // ── B: Diagnose & Beurteilung ─────────────────────────────────────────────
  let sectionB = '';
  switch (diag) {
    case 'PA':
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nPrimärer Hyperaldosteronismus (PA)\n\nPROCEDERE:\n${paRec}\n\nTHERAPIEREGIME:\nEinleitung einer Aldosteronsyntheseblocker/MRA-Therapie.`;
      break;
    case 'NAST': {
      const caveText = (hasRaas && hasStableCKD)
        ? `INFO: Patient ist unter RAAS-Blockade nierenstabil (Baseline Krea ${s2.comorbidities.renal.baselineKrea || '?'} mg/dL). Bilaterale NAST höchst unwahrscheinlich.`
        : `⚠️ CAVE: RAAS-Blockade erst nach Bildgebung oder nur unter strenger Krea/K⁺-Kontrolle 1 Woche nach Start! Gefahr des akuten Nierenversagens bei bilateraler Stenose.`;
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nDringender Verdacht auf renovaskuläre Hypertonie (NAST)\n\nIndikation zur Nierenarterien-Duplexsonographie gegeben.\nBei positivem Nachweis: Zuweisung ad Angiologie/Zentrum zur CT-Angio/Intervention.\nBei negativem Nachweis und Alter < 50 J.: MR-Angio zum Ausschluss FMD empfohlen.\n\nBLUTDRUCKEINSTELLUNG:\nPrimär über Calciumkanalblocker (z.B. Amlodipin).\n\n${caveText}`;
      break;
    }
    case 'LREH_CUSHING': {
      let sub: string;
      if (hasHypoK && hasAlkalosis)  sub = 'V.a. ENaC-Überaktivität (Liddle/AME/Lakritz).\nTherapie: Amilorid/Triamteren. ⚠️ Spironolacton UNWIRKSAM! Striktes Lakritz-Verbot. Vorstellung Nephrologie.';
      else if (hasHyperK && hasAcidosis) sub = 'V.a. Pseudohypoaldosteronismus Typ II (Gordon).\nTherapie: Thiazid-Diuretika. Vorstellung Nephrologie empfohlen.';
      else if (hasDiabetes)          sub = '🚨 RED FLAG: Low-Renin Profil bei Diabetes.\nDringender V.a. Hyperkortisolismus (Cushing). Dexamethason-Hemmtest indiziert. Vorstellung Endokrinologie dringend.';
      else                           sub = 'Salzsensitive Volumenhypertonie.\nTherapie: Kochsalzrestriktion, Standard-Leitlinientherapie ESC. Kontrolle beim Zuweiser.';
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nLow-Renin Essentielle Hypertonie / Cushing / Differentialdiagnose\n\n${sub}`;
      break;
    }
    case 'PHAEO':
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nHochgradiger Verdacht auf Phäochromozytom / Paragangliom\n\n🚨 CAVE: Absolute Kontraindikation für Betablocker-Monotherapie!\n\nSOFORTMASSNAHMEN:\n• Primär Alpha-Blockade: Doxazosin oder Phenoxybenzamin\n• Umgehende Zuweisung an endokrinologische Spezialambulanz\n• Bildgebung (CT Abdomen/Thorax)\n• Genetische Beratung`;
      break;
    case 'ESSENTIAL_HTN': {
      const lastLine = ownClinic
        ? 'Die weitere Einstellung und kardiometabolische Betreuung wird in unserer Spezial-Sprechstunde übernommen.'
        : 'Bitte strenge Kontrolle von Hyperlipidämie, Diabetes und Herzinsuffizienz (falls zutreffend) durch den Zuweiser.';
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nEssentielle Hypertonie (kein Hinweis auf endokrine/renovaskuläre Ursache)\n\nEMPFEHLUNG:\nOptimierung der Dreifachtherapie (RAASi + CCB + Thiazid) nach ESC-Leitlinien 2023.\n\n${lastLine}`;
      break;
    }
    default:
      sectionB = `B. DIAGNOSE & BEURTEILUNG\n\nNicht konklusiv – weitere Diagnostik erforderlich.\nWiedervorstellung zur erneuten Labordiagnostik unter standardisierten Bedingungen empfohlen.`;
  }

  // ── C: Therapieempfehlung ─────────────────────────────────────────────────
  const sectionC = `C. DETAILLIERTE THERAPIEEMPFEHLUNG\n\nEmpfohlene Medikation:\n${medTable(finalMedication)}`;

  // ── D: Follow-up ──────────────────────────────────────────────────────────
  const fuText = computeFollowUpText(diag);
  const fuLocationLine = followUpLocation === 'PAVIE'
    ? 'Nach Rücksprache mit dem Patienten erfolgen die anstehenden Verlaufskontrollen in unserer PAVIE Clinic.'
    : followUpLocation === 'ZUWEISER'
    ? 'Nach Rücksprache mit dem Patienten erfolgen die anstehenden Verlaufskontrollen bei Ihnen als primärem Zuweiser.'
    : '';
  const sectionD = `D. FOLLOW-UP STRATEGIE & GEPLANTE KONTROLLEN\n\n${fuLocationLine ? fuLocationLine + '\n\n' : ''}${fuText}`;

  // ── E: Individuelle Notizen ───────────────────────────────────────────────
  const combined = [progressNotes, notes].filter(Boolean).join('\n\n');
  const sectionE = `E. INDIVIDUELLE NOTIZEN / VERLAUF\n\n${combined || '(keine Einträge)'}`;

  return [sectionA, sectionB, sectionC, sectionD, sectionE].join('\n\n');
}
