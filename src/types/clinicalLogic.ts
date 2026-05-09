import type { Step3ClinicData } from './case';

// ─── Laborgrenzwerte ──────────────────────────────────────────────────────────

export const LAB_CUTOFFS = {
  AA2R_SCREENING:       3.9,   // Positives Screening
  AA2R_SPECIFIC:        6.6,   // Hohe Spezifität 93%
  PRAS_PHA_PATHWAY:     200,   // Cut-off für PHA-Verdacht (supprimiertes Renin)
  PRAS_NAST_HIGH:       1000,  // Hohe Renin-Aktivität → sekundärer Hyperaldo
  ALDO_CONFIRMATION:    208,   // Mindestwert für klinische Relevanz (pmol/L)
  ALDO_NAST_HIGH:       400,   // Erhöht bei NAST
  // Freie Plasma-Metanephrine (pg/mL) — institutionelle ULN-Werte
  METANEPHRINE_ULN:     90,    // Obere Normgrenze Metanephrin
  NORMETANEPHRINE_ULN:  180,   // Obere Normgrenze Normetanephrin
} as const;

// ─── Flag-Typen ───────────────────────────────────────────────────────────────

export type FlagSeverity = 'red' | 'orange' | 'yellow' | 'info';

export interface ClinicalFlag {
  id: string;
  severity: FlagSeverity;
  title: string;
  text: string;
}

// ─── Regelwerk ────────────────────────────────────────────────────────────────

export function computeFlags(lab: Step3ClinicData): ClinicalFlag[] {
  const flags: ClinicalFlag[] = [];
  const { tripleA, metanephrines } = lab;

  const aa2r  = tripleA.aa2R;
  const praS  = tripleA.praS;
  const aldo  = tripleA.aldosteronMS;
  const meta  = metanephrines.metanephrine;
  const normeta = metanephrines.normetanephrine;

  // ── PHA hochgradiger Verdacht (ROT) ────────────────────────────────────────
  if (
    aa2r !== null && praS !== null && aldo !== null &&
    aa2r > LAB_CUTOFFS.AA2R_SPECIFIC &&
    praS < LAB_CUTOFFS.PRAS_PHA_PATHWAY &&
    aldo >= LAB_CUTOFFS.ALDO_CONFIRMATION
  ) {
    flags.push({
      id: 'PHA_HIGH',
      severity: 'red',
      title: 'Hochgradiger V.a. Primären Hyperaldosteronismus',
      text: 'AA2-R > 6.6, PRA-S supprimiert (< 200), Aldosteron ≥ 208 pmol/L. Spezifität > 93 %. Sofortige Bestätigung empfohlen.',
    });
  }
  // ── PHA Screening positiv (ORANGE) — nur wenn kein roter PHA-Flag ─────────
  else if (
    aa2r !== null && praS !== null && aldo !== null &&
    aa2r > LAB_CUTOFFS.AA2R_SCREENING &&
    aa2r <= LAB_CUTOFFS.AA2R_SPECIFIC &&
    praS < LAB_CUTOFFS.PRAS_PHA_PATHWAY &&
    aldo >= LAB_CUTOFFS.ALDO_CONFIRMATION
  ) {
    flags.push({
      id: 'PHA_SCREEN',
      severity: 'orange',
      title: 'Positives Screening – Primärer Hyperaldosteronismus',
      text: 'AA2-R zwischen 3.9 und 6.6, PRA-S supprimiert. Weitere Abklärung (Bestätigungstest) indiziert.',
    });
  }

  // ── NAST / Sekundärer Hyperaldosteronismus (ORANGE) ────────────────────────
  if (
    praS !== null && aldo !== null &&
    praS > LAB_CUTOFFS.PRAS_NAST_HIGH &&
    aldo > LAB_CUTOFFS.ALDO_NAST_HIGH
  ) {
    flags.push({
      id: 'NAST',
      severity: 'orange',
      title: 'V.a. Sekundären Hyperaldosteronismus',
      text: 'PRA-S stark erhöht (> 1000), Aldosteron > 400 pmol/L. Differentialdiagnose: NAST, renovaskuläre Hypertonie. Doppler-Sonographie empfohlen.',
    });
  }

  // ── Low-Renin / Low-Aldo (GELB) ────────────────────────────────────────────
  if (
    praS !== null && aldo !== null &&
    praS < LAB_CUTOFFS.PRAS_PHA_PATHWAY &&
    aldo < LAB_CUTOFFS.ALDO_CONFIRMATION &&
    flags.every((f) => f.id !== 'PHA_HIGH' && f.id !== 'PHA_SCREEN')
  ) {
    flags.push({
      id: 'LRLA',
      severity: 'yellow',
      title: 'Low-Renin / Low-Aldo Profil',
      text: 'PRA-S supprimiert ohne ausreichende Aldosteron-Erhöhung. Differentialdiagnosen: Liddle-Syndrom, Cushing, Gordon-Syndrom, Lakritz-Abusus.',
    });
  }

  // ── Phäochromozytom hochgradig (ROT) — > 3× ULN ───────────────────────────
  const metaRatio  = meta  !== null ? meta  / LAB_CUTOFFS.METANEPHRINE_ULN    : 0;
  const nmetaRatio = normeta !== null ? normeta / LAB_CUTOFFS.NORMETANEPHRINE_ULN : 0;
  const maxRatio   = Math.max(metaRatio, nmetaRatio);

  if ((meta !== null || normeta !== null) && maxRatio > 3) {
    flags.push({
      id: 'PHAEO_HIGH',
      severity: 'red',
      title: 'Hochgradiger V.a. Phäochromozytom',
      text: `Freie Plasma-Metanephrine > 3× ULN (Faktor ${maxRatio.toFixed(1)}×). Dringende weitere Diagnostik: CT Abdomen/Thorax, Genetik.`,
    });
  } else if ((meta !== null || normeta !== null) && maxRatio > 2) {
    flags.push({
      id: 'PHAEO_MID',
      severity: 'orange',
      title: 'V.a. Katecholamin-Exzess',
      text: `Freie Plasma-Metanephrine > 2× ULN (Faktor ${maxRatio.toFixed(1)}×). Wiederholungsmessung und bildgebende Diagnostik empfohlen.`,
    });
  }

  return flags;
}
