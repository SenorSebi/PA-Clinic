import type { Step1Criteria, TriageRecommendation } from './case';

// ─── Punktetabelle ────────────────────────────────────────────────────────────

type CriterionKey =
  | 'spontaneousHypokalemia' | 'diureticHypokalemia' | 'sodiumHigh' | 'metabolicAlkalosis'
  | 'resistantHtn4Plus' | 'controlledHtn3' | 'uncontrolledHtn2PlusHypoK'
  | 'stage2Htn'
  | 'afib' | 'osasAndHtn' | 'lvhCkdExcess'
  | 'ageUnder40' | 'age40To50NoRisk' | 'familyHistoryPaStroke'
  | 'adrenalIncidentaloma';

export const POINTS: Record<CriterionKey, number> = {
  spontaneousHypokalemia:     3,
  diureticHypokalemia:        2,
  sodiumHigh:                 1,
  metabolicAlkalosis:         1,
  resistantHtn4Plus:          2,
  controlledHtn3:             2,
  uncontrolledHtn2PlusHypoK:  3,
  stage2Htn:                  1,
  afib:                       2,
  osasAndHtn:                 2,
  lvhCkdExcess:               1,
  ageUnder40:                 2,
  age40To50NoRisk:            1,
  familyHistoryPaStroke:      1,
  adrenalIncidentaloma:       3,
};

// Keys die 3 Punkte geben — Trigger für HIGH_PRIORITY
const THREE_POINT_KEYS = new Set<string>(
  Object.entries(POINTS).filter(([, v]) => v === 3).map(([k]) => k)
);

export function computeScore(criteria: Step1Criteria): number {
  let total = 0;
  for (const category of Object.values(criteria)) {
    for (const [key, active] of Object.entries(category)) {
      if (active) total += POINTS[key as CriterionKey] ?? 0;
    }
  }
  return total;
}

export function computeTriage(criteria: Step1Criteria, score: number): TriageRecommendation {
  const hasThreePointer = Object.values(criteria).some((cat) =>
    Object.entries(cat).some(([key, active]) => active && THREE_POINT_KEYS.has(key))
  );
  if (hasThreePointer || score >= 4) return 'HIGH_PRIORITY';
  if (score >= 2) return 'EXTENDED_WORKUP';
  return 'LOW_PRIORITY';
}
