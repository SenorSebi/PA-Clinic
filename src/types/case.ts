// ─── Status Enum ──────────────────────────────────────────────────────────────

export type CaseStatus =
  | '0_REGISTRATION'
  | '1_REFERRAL'
  | '2_PREP'
  | '3_CLINIC'
  | '4_SYNTHESIS'
  | '5_OUTPUT'
  | '6_FOLLOWUP';

// ─── Step 0 ───────────────────────────────────────────────────────────────────

export type Gender = 'Männlich' | 'Weiblich' | 'Divers';

export interface PatientInfo {
  name: string;
  age: number | null;
  gender: Gender | '';
}

export interface Step0PatientRegistration {
  isComplete: boolean;
  patientInfo: PatientInfo;
}

// ─── Step 1 ───────────────────────────────────────────────────────────────────

export interface Step1Criteria {
  biochemical: {
    spontaneousHypokalemia: boolean;    // 3 Pkt
    diureticHypokalemia: boolean;       // 2 Pkt
    sodiumHigh: boolean;                // 1 Pkt
    metabolicAlkalosis: boolean;        // 1 Pkt
  };
  therapyResistance: {
    resistantHtn4Plus: boolean;         // 2 Pkt
    controlledHtn3: boolean;            // 2 Pkt
    uncontrolledHtn2PlusHypoK: boolean; // 3 Pkt
  };
  bloodPressure: {
    stage2Htn: boolean;                 // 1 Pkt
  };
  organDamage: {
    afib: boolean;                      // 2 Pkt
    osasAndHtn: boolean;                // 2 Pkt
    lvhCkdExcess: boolean;              // 1 Pkt
  };
  demographics: {
    ageUnder40: boolean;                // 2 Pkt
    age40To50NoRisk: boolean;           // 1 Pkt
    familyHistoryPaStroke: boolean;     // 1 Pkt
  };
  imaging: {
    adrenalIncidentaloma: boolean;      // 3 Pkt
  };
}

export type TriageRecommendation = 'HIGH_PRIORITY' | 'EXTENDED_WORKUP' | 'LOW_PRIORITY';

export interface Step1Referral {
  isApproved: boolean | null;
  score: number;
  triageRecommendation: TriageRecommendation;
  criteria: Step1Criteria;
}

// ─── Step 2 ───────────────────────────────────────────────────────────────────

export type CkdStage = 'G1' | 'G2' | 'G3' | 'G4' | 'G5';
export type DiabetesType = 'Typ 1' | 'Typ 2' | null;
export type ThyroidFunction = 'Überfunktion' | 'Unterfunktion' | null;
export type HeartFailureType = 'HFpEF' | 'HFrEF' | null;

export interface Comorbidities {
  cardiac: {
    khk: { active: boolean; history: string };
    vhf: boolean;
    lvh: boolean;
    heartFailure: HeartFailureType;
  };
  cerebral: {
    cavk: { active: boolean; history: string };
  };
  metabolic: {
    diabetes: { type: DiabetesType; insulinDependent: boolean };
    thyroid: { function: ThyroidFunction; substitution: boolean };
    hyperlipidemia: boolean;
  };
  renal: {
    active: boolean;
    stage: CkdStage | null;
    baselineKrea: string;
    baselineEgfr: string;
  };
}

export interface Medication {
  id: string;
  name: string;
  drugClass: string;
  dosageMg: number;
  frequency: string;
}

export type DippingStatus =
  | 'Ausstehend'
  | 'Dipper'
  | 'Non-Dipper'
  | 'Reverse-Dipper'
  | 'Extreme-Dipper';

export interface Abpm24h {
  daySystolic: number | null;
  dayDiastolic: number | null;
  nightSystolic: number | null;
  nightDiastolic: number | null;
  dippingStatus: DippingStatus;
}

export interface Step2PatientPrep {
  isComplete: boolean;
  comorbidities: Comorbidities;
  medications: Medication[];
  abpm24h: Abpm24h;
}

// ─── Step 3 ───────────────────────────────────────────────────────────────────

export interface TripleA {
  angiotensin1: number | null;
  angiotensin2: number | null;
  aldosteronMS: number | null;
  praS: number | null;
  aceS: number | null;
  aa2R: number | null;
}

export interface Metanephrines {
  metanephrine: number | null;
  normetanephrine: number | null;
}

export interface PocVBGA {
  ph: number | null;
  pco2: number | null;
  potassium: number | null;
  chloride: number | null;
  sodium: number | null;
  hco3: number | null;
  baseExcess: number | null;
}

export interface UrineSpontaneous {
  sodium: number | null;
  chloride: number | null;
  potassium: number | null;
}

export interface Step3ClinicData {
  isComplete: boolean;
  tripleA: TripleA;
  metanephrines: Metanephrines;
  pocVBGA: PocVBGA;
  urineSpontaneous: UrineSpontaneous;
}

// ─── Steps 4–6 ────────────────────────────────────────────────────────────────

export type DiagnosisOption =
  | 'PA'
  | 'NAST'
  | 'LREH_CUSHING'
  | 'PHAEO'
  | 'ESSENTIAL_HTN'
  | 'INCONCLUSIVE';

export interface Step4Synthesis {
  isComplete: boolean;
  selectedDiagnosis: DiagnosisOption | null;
  doctorNotes: string;
}

export type CtFinding = 'Unauffällig/Bilateral' | 'Adenom >10mm' | '';

export type FollowUpLocation = 'PAVIE' | 'ZUWEISER' | null;

export interface PaSubtypeScore {
  probabilityBPA: number;
  probabilityAPA: number;
  recommendation: string;
}

export interface FinalMedication {
  name: string;
  dosage: string;
  frequency: string;
}

export interface Step5Output {
  isComplete: boolean;
  ctFinding: CtFinding;
  oxocortisol: number | null;
  ownClinicFollowUp: boolean;
  followUpLocation: FollowUpLocation;
  paSubtypeScore: PaSubtypeScore | null;
  finalMedication: FinalMedication[];
  generatedReport: string;
  progressNotes: string;
}

export interface ControlResult {
  done: boolean;
  date: string;
  rrSystolic: string;
  rrDiastolic: string;
  potassium: string;
  renin: string;
  notes: string;
}

export interface Step6FollowUp {
  isComplete: boolean;
  controlResults: Record<string, ControlResult>;
  verlaufschronik: string;
}

// ─── Workflow ─────────────────────────────────────────────────────────────────

export interface Workflow {
  step0_patientRegistration: Step0PatientRegistration;
  step1_referral: Step1Referral;
  step2_patientPrep: Step2PatientPrep;
  step3_clinicData: Step3ClinicData;
  step4_synthesis: Step4Synthesis;
  step5_output: Step5Output;
  step6_followUp: Step6FollowUp;
}

// ─── Root Case ────────────────────────────────────────────────────────────────

export interface PatientCase {
  caseId: string;
  currentStatus: CaseStatus;
  workflow: Workflow;
}

// ─── Navigation Metadata ──────────────────────────────────────────────────────

export interface StepMeta {
  id: CaseStatus;
  label: string;
  shortLabel: string;
}

export const STEPS: StepMeta[] = [
  { id: '0_REGISTRATION', label: 'Schritt 0 – Akte anlegen',          shortLabel: 'Akte anlegen'  },
  { id: '1_REFERRAL',     label: 'Schritt 1 – Zuweisung',             shortLabel: 'Zuweisung'     },
  { id: '2_PREP',         label: 'Schritt 2 – Anamnese & Vorbefunde', shortLabel: 'Anamnese'      },
  { id: '3_CLINIC',       label: 'Schritt 3 – Klinikdaten',           shortLabel: 'Klinikdaten'   },
  { id: '4_SYNTHESIS',    label: 'Schritt 4 – Synthese',              shortLabel: 'Synthese'      },
  { id: '5_OUTPUT',       label: 'Schritt 5 – Ausgabe',               shortLabel: 'Ausgabe'       },
  { id: '6_FOLLOWUP',     label: 'Schritt 6 – Nachsorge',             shortLabel: 'Nachsorge'     },
];

export const STATUS_ORDER: CaseStatus[] = STEPS.map((s) => s.id);
