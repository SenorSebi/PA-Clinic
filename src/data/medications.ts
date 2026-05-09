export interface MedTemplate {
  name: string;
  drugClass: string;
  defaultMg: number;
}

export const MEDICATION_DB: MedTemplate[] = [
  { name: 'Ramipril',        drugClass: 'ACE-Hemmer',           defaultMg: 5    },
  { name: 'Lisinopril',      drugClass: 'ACE-Hemmer',           defaultMg: 10   },
  { name: 'Enalapril',       drugClass: 'ACE-Hemmer',           defaultMg: 5    },
  { name: 'Candesartan',     drugClass: 'AT1-Antagonist',       defaultMg: 16   },
  { name: 'Valsartan',       drugClass: 'AT1-Antagonist',       defaultMg: 80   },
  { name: 'Olmesartan',      drugClass: 'AT1-Antagonist',       defaultMg: 20   },
  { name: 'Amlodipin',       drugClass: 'Calciumkanalblocker',  defaultMg: 5    },
  { name: 'Felodipin',       drugClass: 'Calciumkanalblocker',  defaultMg: 5    },
  { name: 'Lercanidipin',    drugClass: 'Calciumkanalblocker',  defaultMg: 10   },
  { name: 'Spironolacton',   drugClass: 'MRA',                  defaultMg: 25   },
  { name: 'Eplerenon',       drugClass: 'MRA',                  defaultMg: 25   },
  { name: 'Bisoprolol',      drugClass: 'Betablocker',          defaultMg: 5    },
  { name: 'Metoprolol',      drugClass: 'Betablocker',          defaultMg: 50   },
  { name: 'Nebivolol',       drugClass: 'Betablocker',          defaultMg: 5    },
  { name: 'Carvedilol',      drugClass: 'Betablocker',          defaultMg: 12.5 },
  { name: 'HCT',             drugClass: 'Thiazid-Diuretikum',   defaultMg: 12.5 },
  { name: 'Chlortalidon',    drugClass: 'Thiazid-Diuretikum',   defaultMg: 12.5 },
  { name: 'Indapamid',       drugClass: 'Thiazid-Diuretikum',   defaultMg: 1.5  },
  { name: 'Furosemid',       drugClass: 'Schleifendiuretikum',  defaultMg: 40   },
  { name: 'Torasemid',       drugClass: 'Schleifendiuretikum',  defaultMg: 5    },
  { name: 'Doxazosin',       drugClass: 'Alpha-Blocker',        defaultMg: 4    },
  { name: 'Clonidin',        drugClass: 'Zentrales Antihypert.',defaultMg: 0.075},
  { name: 'Moxonidin',       drugClass: 'Zentrales Antihypert.',defaultMg: 0.2  },
];

// Klassen-Farben für Badge-Styling
export const CLASS_COLORS: Record<string, { bg: string; text: string }> = {
  'ACE-Hemmer':           { bg: '#dbeafe', text: '#1d4ed8' },
  'AT1-Antagonist':       { bg: '#ede9fe', text: '#6d28d9' },
  'Calciumkanalblocker':  { bg: '#fce7f3', text: '#9d174d' },
  'MRA':                  { bg: '#fee2e2', text: '#b91c1c' },
  'Betablocker':          { bg: '#dcfce7', text: '#166534' },
  'Thiazid-Diuretikum':   { bg: '#fef3c7', text: '#92400e' },
  'Schleifendiuretikum':  { bg: '#ffedd5', text: '#9a3412' },
  'Alpha-Blocker':        { bg: '#f0fdf4', text: '#15803d' },
  'Zentrales Antihypert.':{ bg: '#f1f5f9', text: '#475569' },
};
