import type { Step3ClinicData } from './case';

// ─── Laborgrenzwerte ──────────────────────────────────────────────────────────

export const LAB_CUTOFFS = {
  AA2R_SCREENING:          3.9,  // Positives Screening
  AA2R_SPECIFIC:           6.6,  // Hohe Spezifität 93%
  PRAS_PHA_PATHWAY:        200,  // Cut-off für PHA-Verdacht (supprimiertes Renin)
  PRAS_NAST_HIGH:          1000, // Hohe Renin-Aktivität → sekundärer Hyperaldo
  ALDO_CONFIRMATION:       208,  // Mindestwert für klinische Relevanz (pmol/L)
  ALDO_NAST_HIGH:          400,  // Erhöht bei NAST
  // Freie Plasma-Metanephrine (pg/mL) — institutionelle ULN-Werte
  METANEPHRINE_ULN:        90,   // Obere Normgrenze Metanephrin
  NORMETANEPHRINE_ULN:     180,  // Obere Normgrenze Normetanephrin
  // Harn-Elektrolyte (Spontanurin, mmol/L)
  URINE_K_WASTING:         30,   // Renaler K⁺-Verlust ab diesem Wert bei Hypokaliämie
  URINE_K_SEVERE_WASTING:  40,   // Schwerer renaler K⁺-Verlust
  URINE_NA_K_RATIO_MINC:   1.0,  // Na⁺/K⁺-Ratio < 1 → Mineralokortikoid-Exzess
  URINE_NA_LOW:            20,   // Urin-Na⁺ < 20 → renale Na⁺-Retention (Gordon / Liddle)
  URINE_CL_LIDDLE:         20,   // Urin-Cl⁻ > 20 bei met. Alk. + HypoK → Liddle
  SERUM_K_HYPERKALEMIA:    5.0,  // Hyperkaliämie-Grenze (Gordon-Syndrom)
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

export interface FlagContext {
  hasDiabetes?: boolean;
}

export function computeFlags(lab: Step3ClinicData, ctx: FlagContext = {}): ClinicalFlag[] {
  const flags: ClinicalFlag[] = [];
  const { tripleA, metanephrines, pocVBGA, urineSpontaneous } = lab;

  const aa2r        = tripleA.aa2R;
  const praS        = tripleA.praS;
  const aldo        = tripleA.aldosteronMS;
  const meta        = metanephrines.metanephrine;
  const normeta     = metanephrines.normetanephrine;
  const serumK      = pocVBGA.potassium;
  const urineK      = urineSpontaneous.potassium;
  const urineNa     = urineSpontaneous.sodium;
  // shared derived flags used across multiple rules
  const hasHypokalemia = serumK !== null && serumK < 3.5;
  const metAlkalosis   = (pocVBGA.hco3 !== null && pocVBGA.hco3 > 26)
                      || (pocVBGA.baseExcess !== null && pocVBGA.baseExcess > 2);

  // PraS ist optional: fehlt er, gilt die Suppression als durch AA2R impliziert.
  // Ist er eingetragen und ≥ 200, wird der PA-Alarm blockiert.
  const prasSuppressed = praS === null || praS < LAB_CUTOFFS.PRAS_PHA_PATHWAY;
  const prasPending    = praS === null;

  // ── PHA hochgradiger Verdacht (ROT) ────────────────────────────────────────
  if (
    aa2r !== null && aldo !== null &&
    aa2r > LAB_CUTOFFS.AA2R_SPECIFIC &&
    aldo >= LAB_CUTOFFS.ALDO_CONFIRMATION &&
    prasSuppressed
  ) {
    flags.push({
      id: 'PHA_HIGH',
      severity: 'red',
      title: 'Hochgradiger V.a. Primären Hyperaldosteronismus',
      text: prasPending
        ? 'AA2-R > 6.6, Aldosteron ≥ 208 pmol/L. Spezifität > 93 %. PRA-S noch ausstehend – Renin-Suppression durch AA2-R impliziert. Sofortige Bestätigung empfohlen.'
        : 'AA2-R > 6.6, PRA-S supprimiert (< 200), Aldosteron ≥ 208 pmol/L. Spezifität > 93 %. Sofortige Bestätigung empfohlen.',
    });
  }
  // ── PHA Screening positiv (ORANGE) — nur wenn kein roter PHA-Flag ─────────
  else if (
    aa2r !== null && aldo !== null &&
    aa2r > LAB_CUTOFFS.AA2R_SCREENING &&
    aa2r <= LAB_CUTOFFS.AA2R_SPECIFIC &&
    aldo >= LAB_CUTOFFS.ALDO_CONFIRMATION &&
    prasSuppressed
  ) {
    flags.push({
      id: 'PHA_SCREEN',
      severity: 'orange',
      title: 'Positives Screening – Primärer Hyperaldosteronismus',
      text: prasPending
        ? 'AA2-R zwischen 3.9 und 6.6, Aldosteron ≥ 208 pmol/L. PRA-S noch ausstehend – Renin-Suppression durch AA2-R impliziert. Bestätigungstest indiziert.'
        : 'AA2-R zwischen 3.9 und 6.6, PRA-S supprimiert. Weitere Abklärung (Bestätigungstest) indiziert.',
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

  // ── Gordon-Syndrom (Pseudohypoaldosteronismus Typ II) ──────────────────────
  // Met. Azidose + Hyperkaliämie + niedriges Urin-Na⁺
  const metAcidosis  = (pocVBGA.hco3 !== null && pocVBGA.hco3 < 22)
                    || (pocVBGA.baseExcess !== null && pocVBGA.baseExcess < -2);
  const hyperkalemia = serumK !== null && serumK > LAB_CUTOFFS.SERUM_K_HYPERKALEMIA;
  const urineNaLow   = urineNa !== null && urineNa < LAB_CUTOFFS.URINE_NA_LOW;

  if (metAcidosis && hyperkalemia && urineNaLow) {
    flags.push({
      id: 'GORDON',
      severity: 'orange',
      title: 'V.a. Gordon-Syndrom (Pseudohypoaldosteronismus Typ II)',
      text: `Metabole Azidose + Hyperkaliämie (K⁺ ${serumK} mmol/L) + Urin-Na⁺ < 20 mmol/L. WNK-Kinase-Defekt führt zu inadäquater NaCl-Retention und gestörter K⁺/H⁺-Exkretion. Therapie: Thiazide. Vorstellung Nephrologie empfohlen.`,
    });
  }

  // ── Liddle-Syndrom ─────────────────────────────────────────────────────────
  // Met. Alkalose + Hypokaliämie + niedriges Urin-Na⁺ + hohes Urin-Cl⁻
  const urineCl      = urineSpontaneous.chloride;
  const urineCl_high = urineCl !== null && urineCl > LAB_CUTOFFS.URINE_CL_LIDDLE;

  if (metAlkalosis && hasHypokalemia && urineNaLow && urineCl_high) {
    flags.push({
      id: 'LIDDLE',
      severity: 'orange',
      title: 'V.a. Liddle-Syndrom (ENaC-Gain-of-Function)',
      text: `Met. Alkalose + Hypokaliämie + Urin-Na⁺ < 20 + Urin-Cl⁻ > 20 mmol/L. Konstitutiv aktiver ENaC → exzessive Na⁺-Retention, K⁺-Verlust, Volumen-HTN. ⚠️ Aldosteron erniedrigt/supprimiert! Spironolacton UNWIRKSAM. Therapie: Amilorid/Triamteren.`,
    });
  }

  // ── Cushing-Syndrom ────────────────────────────────────────────────────────
  // Diabetes + Hyperaldo-Konstellation (met. Alk + HypoK + hohes Urin-K⁺)
  // aber Aldosteron normal/niedrig + Renin supprimiert → ACTH-getrieben
  const cushingPattern =
    ctx.hasDiabetes &&
    metAlkalosis &&
    hasHypokalemia &&
    urineK !== null && urineK >= LAB_CUTOFFS.URINE_K_WASTING &&
    aldo !== null && aldo < LAB_CUTOFFS.ALDO_CONFIRMATION &&
    praS !== null && praS < LAB_CUTOFFS.PRAS_PHA_PATHWAY;

  if (cushingPattern) {
    flags.push({
      id: 'CUSHING',
      severity: 'red',
      title: '🚨 V.a. Cushing-Syndrom (ACTH-getriebener Mineralokortikoid-Exzess)',
      text: `Bekannter Diabetes + Hyperaldo-Konstellation (met. Alk, Hypokaliämie, renaler K⁺-Verlust) bei normalem/niedrigem Aldosteron (${aldo} pmol/L) und supprimiertem Renin (PRA-S ${praS}). Kortisol aktiviert Mineralokortikoid-Rezeptoren direkt. Dexamethason-Hemmtest + ACTH-Messung indiziert. Dringende Vorstellung Endokrinologie.`,
    });
  }

  // ── Harn-Elektrolyte: renaler K⁺-Verlust ──────────────────────────────────

  if (urineK !== null && hasHypokalemia) {
    if (urineK >= LAB_CUTOFFS.URINE_K_SEVERE_WASTING) {
      flags.push({
        id: 'URINE_K_SEVERE',
        severity: 'red',
        title: 'Schwerer renaler Kaliumverlust',
        text: `Urin-K⁺ ${urineK} mmol/L trotz Hypokaliämie (Serum-K⁺ ${serumK} mmol/L). Hochgradiger V.a. Mineralokortikoid-Exzess (PA, Cushing, Liddle-Syndrom).`,
      });
    } else if (urineK >= LAB_CUTOFFS.URINE_K_WASTING) {
      flags.push({
        id: 'URINE_K_WASTING',
        severity: 'orange',
        title: 'Renaler Kaliumverlust bei Hypokaliämie',
        text: `Urin-K⁺ ${urineK} mmol/L trotz Serum-K⁺ ${serumK} mmol/L. Inadäquate renale K⁺-Retention → V.a. Mineralokortikoid-Exzess oder Diuretika-Effekt.`,
      });
    } else if (urineK < 20) {
      flags.push({
        id: 'URINE_K_EXTRARENAL',
        severity: 'info',
        title: 'Extrarenaler Kaliumverlust',
        text: `Urin-K⁺ ${urineK} mmol/L bei Hypokaliämie → adäquate renale Retention. Gastrointestinale Ursache (Erbrechen, Diarrhoe) oder Medikamente wahrscheinlicher.`,
      });
    }
  }

  // ── Harn Na⁺/K⁺-Ratio: Mineralokortikoid-Marker ──────────────────────────
  if (urineNa !== null && urineK !== null && urineK > 0) {
    const naKRatio = urineNa / urineK;
    if (naKRatio < LAB_CUTOFFS.URINE_NA_K_RATIO_MINC) {
      flags.push({
        id: 'URINE_NA_K_LOW',
        severity: 'yellow',
        title: 'Niedrige Urin Na⁺/K⁺-Ratio',
        text: `Na⁺/K⁺-Ratio ${naKRatio.toFixed(2)} (< 1.0). Hohes Aldosteron fördert Na⁺-Retention und K⁺-Exkretion → unterstützt Mineralokortikoid-Exzess (PA).`,
      });
    }
  }

  return flags;
}
