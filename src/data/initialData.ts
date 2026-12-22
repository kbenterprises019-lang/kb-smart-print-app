import type { Branch, CloudDocument, PrintOrder, QueuedFile } from '../types';

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'kb-main', code: 'KB-MAIN', name: 'Main Branch', nameKn: 'ಮುಖ್ಯ ಶಾಖೆ', address: 'See official website', domain: 'kb-smart-print.pages.dev', queueCode: 'KB-MAIN', pcOnline: false },
];
export const INITIAL_QUEUED_FILES: QueuedFile[] = [];
export const INITIAL_ORDERS: PrintOrder[] = [];

export const INITIAL_DOCUMENTS: CloudDocument[] = [
  {
    id: 'doc-1',
    name: 'Semester_Project_Report.pdf',
    docType: 'pdf',
    pages: 42,
    sizeMB: 3.4,
    updatedLabel: 'Saved 14m ago',
    subtitle: '42 pages · Saved 14m ago',
    pdfNotes: {
      3: 'Print pages 1–42 double-sided on Canon 6575 III.',
    },
  },
  {
    id: 'doc-2',
    name: 'Rental_Agreement_KN.docx',
    docType: 'word',
    pages: 3,
    sizeMB: 0.8,
    updatedLabel: 'Saved 2h ago',
    subtitle: '3 pages · Kannada Unicode',
    wordHtml: `<h2>ಬಾಡಿಗೆ ಕರಾರು ಪತ್ರ (Rental Agreement)</h2>
<p>ಈ ದಿನಾಂಕ <strong>19 ಡಿಸೆಂಬರ್ 2026</strong> ರಂದು ಬೆಂಗಳೂರಿನಲ್ಲಿ ಈ ಕೆಳಕಂಡ ಷರತ್ತುಗಳಿಗೊಳಪಟ್ಟು ಈ ಬಾಡಿಗೆ ಕರಾರು ಪತ್ರವನ್ನು ಮಾಡಿಕೊಳ್ಳಲಾಗಿದೆ.</p>
<p><strong>1. ಮಾಲೀಕರ ವಿವರ:</strong> ಶ್ರೀ ಕಾರ್ತಿಕ್ ಭಟ್, ಎಂ.ಜಿ ರಸ್ತೆ, ಬೆಂಗಳೂರು.</p>
<p><strong>2. ಮಾಸಿಕ ಬಾಡಿಗೆ:</strong> ಪ್ರತಿ ತಿಂಗಳ 5 ನೇ ತಾರೀಕಿನೊಳಗೆ UPI ಮೂಲಕ ₹14,500 ಪಾವತಿಸತಕ್ಕದ್ದು.</p>
<p>Kannada Unicode fonts render accurately at 600 DPI across both single-sided and double-sided print runs.</p>`,
  },
  {
    id: 'doc-3',
    name: 'Lab_Budget_2026.xlsx',
    docType: 'excel',
    pages: 2,
    sizeMB: 0.4,
    updatedLabel: 'Yesterday',
    subtitle: '2 sheets · Formulas active',
    sheetData: [
      ['Item', 'Qty', 'Unit ₹', 'Total ₹'],
      ['A4 Copier Paper (Ream)', '12', '280', '=B2*C2'],
      ['Spiral Binding Coils', '40', '18', '=B3*C3'],
      ['Canon Toner Cartridge', '2', '3450', '=B4*C4'],
      ['Grand Total', '', '', '=SUM(D2:D4)'],
    ],
  },
  {
    id: 'doc-4',
    name: 'Cloud_Queue_Pitch.pptx',
    docType: 'ppt',
    pages: 4,
    sizeMB: 1.9,
    updatedLabel: 'Dec 15',
    subtitle: '4 slides · Ready to export',
    slides: [
      {
        id: 's1',
        title: 'KB Smart Print',
        body: '24/7 Cloud Print Queue with Instant UPI Verification & Built-in Office Editors.',
        accent: '#0037B0',
      },
      {
        id: 's2',
        title: 'Zero Counter Waiting',
        body: 'Upload PDF, Word, Excel, PowerPoint or photos from anywhere. Pick up using your counter QR code.',
        accent: '#006C4A',
      },
      {
        id: 's3',
        title: 'Kannada Unicode Native',
        body: 'Voice typing, OCR text extraction, and 600 DPI embedded Kannada typography.',
        accent: '#7F2500',
      },
      {
        id: 's4',
        title: 'Auto-Delete Privacy',
        body: 'All print files are purged automatically 24 hours after pickup confirmation.',
        accent: '#1D4ED8',
      },
    ],
  },
];

export const DRIVE_SAMPLE_FILES: Array<{
  name: string;
  docType: CloudDocument['docType'];
  pages: number;
  sizeBytes: number;
}> = [
  { name: 'Final_Year_Thesis_v3.pdf', docType: 'pdf', pages: 64, sizeBytes: 5_100_000 },
  { name: 'Kannada_Application_Form.docx', docType: 'word', pages: 2, sizeBytes: 420_000 },
  { name: 'College_ID_Card_Scan.png', docType: 'image', pages: 1, sizeBytes: 1_240_000 },
  { name: 'Workshop_Certificate.pdf', docType: 'pdf', pages: 1, sizeBytes: 860_000 },
];
