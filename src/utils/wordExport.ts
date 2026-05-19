import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
  Header, Footer, PageNumber, LevelFormat,
} from 'docx';
import type { PatientCase, FinalMedication, FollowUpLocation } from '../types/case';

const border = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' };
const cellBorders = { top: border, bottom: border, left: border, right: border };

function heading1(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 160 },
    children: [new TextRun({ text, bold: true, size: 28, font: 'Arial', color: '1A2332' })],
  });
}

function heading2(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text, bold: true, size: 24, font: 'Arial', color: '2563EB' })],
  });
}

function body(text: string, opts?: { bold?: boolean; color?: string }): Paragraph {
  return new Paragraph({
    spacing: { before: 80, after: 80 },
    children: [new TextRun({ text, size: 22, font: 'Arial', bold: opts?.bold, color: opts?.color })],
  });
}

function bullet(text: string): Paragraph {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: { before: 60, after: 60 },
    children: [new TextRun({ text, size: 22, font: 'Arial' })],
  });
}

function divider(): Paragraph {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 1 } },
    spacing: { before: 200, after: 200 },
    children: [],
  });
}

function medTable(meds: FinalMedication[]): Table {
  const headerRow = new TableRow({
    children: ['Medikament', 'Dosis', 'Frequenz'].map((h) =>
      new TableCell({
        borders: cellBorders,
        shading: { fill: '1A2332', type: ShadingType.CLEAR },
        width: { size: 3120, type: WidthType.DXA },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, font: 'Arial', color: 'FFFFFF' })] })],
      })
    ),
  });

  const dataRows = meds.length
    ? meds.map((m) =>
        new TableRow({
          children: [m.name, m.dosage, m.frequency].map((val) =>
            new TableCell({
              borders: cellBorders,
              width: { size: 3120, type: WidthType.DXA },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [new Paragraph({ children: [new TextRun({ text: val || '—', size: 21, font: 'Arial' })] })],
            })
          ),
        })
      )
    : [new TableRow({
        children: [new TableCell({
          borders: cellBorders,
          columnSpan: 3,
          width: { size: 9360, type: WidthType.DXA },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: '(keine Medikamente erfasst)', size: 21, font: 'Arial', italics: true, color: '94A3B8' })] })],
        })],
      })];

  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [3120, 3120, 3120],
    rows: [headerRow, ...dataRows],
  });
}

export async function exportToWord(patientCase: PatientCase, report: string, meds: FinalMedication[], progressNotes: string, _followUpLocation?: FollowUpLocation): Promise<void> {
  const patient = patientCase.workflow.step0_patientRegistration.patientInfo;
  const diag    = patientCase.workflow.step4_synthesis.selectedDiagnosis ?? 'Nicht konklusiv';
  const dateStr = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const diagLabels: Record<string, string> = {
    PA: 'Primärer Hyperaldosteronismus',
    NAST: 'Nierenarterienstenose',
    LREH_CUSHING: 'LR-EH / Cushing / Differentialdiagnose',
    PHAEO: 'Phäochromozytom',
    ESSENTIAL_HTN: 'Essentielle Hypertonie',
    INCONCLUSIVE: 'Nicht konklusiv',
  };

  // Parse report sections B–E from generated text
  const secB = extractSection(report, 'B.', 'C.');
  const secD = extractSection(report, 'D.', 'E.');
  const secE = extractSection(report, 'E.', null);

  const doc = new Document({
    numbering: {
      config: [{
        reference: 'bullets',
        levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
      }],
    },
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 28, bold: true, font: 'Arial', color: '1A2332' },
          paragraph: { spacing: { before: 320, after: 160 }, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 24, bold: true, font: 'Arial', color: '2563EB' },
          paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      ],
    },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // DIN A4
          margin: { top: 1418, right: 1134, bottom: 1134, left: 1701 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '2563EB', space: 1 } },
            spacing: { after: 120 },
            children: [new TextRun({ text: 'PHA Fast-Track Clinic', size: 18, font: 'Arial', color: '64748B' })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Seite ', size: 18, font: 'Arial', color: '94A3B8' }),
              new TextRun({ children: [PageNumber.CURRENT], size: 18, font: 'Arial', color: '94A3B8' }),
            ],
          })],
        }),
      },
      children: [
        // ── A: Kopfdaten ─────────────────────────────────────────────────────
        heading1('Klinischer Bericht – PHA Fast-Track Clinic'),
        body(`Datum: ${dateStr}     Patient: ${[patient.name, patient.age ? patient.age + ' J.' : '', patient.gender].filter(Boolean).join(', ')}`),
        body(`Diagnose: ${diagLabels[diag] ?? diag}`, { bold: true, color: '1A2332' }),
        divider(),

        // ── B: Diagnose & Beurteilung ─────────────────────────────────────────
        heading2('B. Diagnose & Beurteilung'),
        ...secB.split('\n').filter(Boolean).map((line) =>
          line.startsWith('•') ? bullet(line.slice(1).trim()) : body(line)
        ),
        divider(),

        // ── C: Therapieempfehlung ─────────────────────────────────────────────
        heading2('C. Detaillierte Therapieempfehlung'),
        body('Empfohlene Medikation:', { bold: true }),
        new Paragraph({ spacing: { before: 120, after: 120 }, children: [] }),
        medTable(meds),
        new Paragraph({ spacing: { before: 120, after: 120 }, children: [] }),
        divider(),

        // ── D: Follow-up ──────────────────────────────────────────────────────
        heading2('D. Follow-up Strategie & Geplante Kontrollen'),
        ...secD.split('\n').filter(Boolean).map((line) =>
          line.startsWith('Tag') || line.startsWith('•')
            ? bullet(line.replace(/^•\s*/, ''))
            : body(line)
        ),
        divider(),

        // ── E: Notizen & Verlauf ──────────────────────────────────────────────
        heading2('E. Individuelle Notizen / Verlauf'),
        ...(secE || '(keine Einträge)').split('\n').filter(Boolean).map((line) => body(line)),
        ...(progressNotes ? [body(''), body('Verlaufschronik:', { bold: true }), ...progressNotes.split('\n').filter(Boolean).map((line) => body(line))] : []),
      ],
    }],
  });

  const blob = await Packer.toBlob(doc);
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `PHA_Bericht_${patient.name?.replace(/\s+/g, '_') ?? 'Patient'}_${dateStr.replace(/\./g, '-')}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}

function extractSection(text: string, start: string, end: string | null): string {
  const si = text.indexOf(start);
  if (si === -1) return '';
  const ei = end ? text.indexOf(end, si) : text.length;
  const raw = text.slice(si, ei === -1 ? text.length : ei);
  return raw.replace(/^[A-E]\.\s+[A-ZÄÖÜ &\/\-]+\n+/, '').trim();
}
