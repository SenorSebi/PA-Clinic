import {
  createContext,
  useContext,
  useReducer,
  type ReactNode,
  type Dispatch,
} from 'react';
import type { PatientCase, CaseStatus, Workflow } from '../types/case';

// ─── Initial State ────────────────────────────────────────────────────────────

const initialCase: PatientCase = {
  caseId: '',
  currentStatus: '0_REGISTRATION',
  workflow: {
    step0_patientRegistration: {
      isComplete: false,
      patientInfo: { name: '', age: null, gender: '' },
    },
    step1_referral: {
      isApproved: null,
      score: 0,
      triageRecommendation: 'LOW_PRIORITY',
      criteria: {
        biochemical:       { spontaneousHypokalemia: false, diureticHypokalemia: false, sodiumHigh: false, metabolicAlkalosis: false },
        therapyResistance: { resistantHtn4Plus: false, controlledHtn3: false, uncontrolledHtn2PlusHypoK: false },
        bloodPressure:     { stage2Htn: false },
        organDamage:       { afib: false, osasAndHtn: false, lvhCkdExcess: false },
        demographics:      { ageUnder40: false, age40To50NoRisk: false, familyHistoryPaStroke: false },
        imaging:           { adrenalIncidentaloma: false },
      },
    },
    step2_patientPrep: {
      isComplete: false,
      comorbidities: {
        cardiac: {
          khk:          { active: false, history: '' },
          vhf:          false,
          lvh:          false,
          heartFailure: null,
        },
        cerebral: {
          cavk: { active: false, history: '' },
        },
        metabolic: {
          diabetes:      { type: null, insulinDependent: false },
          thyroid:       { function: null, substitution: false },
          hyperlipidemia: false,
        },
        renal: { active: false, stage: null, baselineKrea: '', baselineEgfr: '' },
      },
      medications: [],
      abpm24h: {
        daySystolic:  null,
        dayDiastolic: null,
        nightSystolic: null,
        nightDiastolic: null,
        dippingStatus: 'Ausstehend',
      },
    },
    step3_clinicData: {
      isComplete: false,
      tripleA:          { angiotensin1: null, angiotensin2: null, aldosteronMS: null, praS: null, aceS: null, aa2R: null },
      metanephrines:    { metanephrine: null, normetanephrine: null },
      pocVBGA:          { ph: null, pco2: null, potassium: null, chloride: null, sodium: null, hco3: null, baseExcess: null },
      urineSpontaneous: { sodium: null, chloride: null, potassium: null },
    },
    step4_synthesis: { isComplete: false, selectedDiagnosis: null, doctorNotes: '' },
    step5_output: {
      isComplete: false,
      ctFinding: '',
      oxocortisol: null,
      ownClinicFollowUp: false,
      followUpLocation: null,
      paSubtypeScore: null,
      finalMedication: [],
      generatedReport: '',
      progressNotes: '',
    },
    step6_followUp: {
      isComplete: false,
      controlResults: {},
      verlaufschronik: '',
    },
  },
};

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_CASE_ID'; payload: string }
  | { type: 'SET_STATUS'; payload: CaseStatus }
  | { type: 'UPDATE_WORKFLOW'; payload: Partial<Workflow> }
  | { type: 'RESET' };

// ─── Reducer ──────────────────────────────────────────────────────────────────

function caseReducer(state: PatientCase, action: Action): PatientCase {
  switch (action.type) {
    case 'SET_CASE_ID':      return { ...state, caseId: action.payload };
    case 'SET_STATUS':       return { ...state, currentStatus: action.payload };
    case 'UPDATE_WORKFLOW':  return { ...state, workflow: { ...state.workflow, ...action.payload } };
    case 'RESET':            return { ...initialCase };
    default:                 return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface CaseContextValue {
  state: PatientCase;
  dispatch: Dispatch<Action>;
}

const CaseContext = createContext<CaseContextValue | null>(null);

export function CaseProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(caseReducer, initialCase);
  return <CaseContext.Provider value={{ state, dispatch }}>{children}</CaseContext.Provider>;
}

export function useCaseContext(): CaseContextValue {
  const ctx = useContext(CaseContext);
  if (!ctx) throw new Error('useCaseContext must be used inside <CaseProvider>');
  return ctx;
}
