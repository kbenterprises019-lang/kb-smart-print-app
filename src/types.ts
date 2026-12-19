export type TabId = 'home' | 'print' | 'orders' | 'tools' | 'profile';

export type Language = 'en' | 'kn';

export type PrintCategory = 'bw' | 'colour';

export type PaperSize = 'A4' | 'A3';

export type PrintSides = 'single' | 'double';

export type PhotoCombineMode = 'combine' | 'separate';

export type PhotoGridLayout = 'Auto-fit' | '2-in-1' | '4-in-1' | '6-in-1' | '9-in-1' | '16-in-1';

export type OrderStatus = 'queued' | 'printing' | 'ready' | 'completed';

export type DocType = 'pdf' | 'word' | 'excel' | 'ppt' | 'image';

export type ToolId =
  | 'word-editor'
  | 'excel-editor'
  | 'ppt-editor'
  | 'pdf-editor'
  | 'pdf-inverter'
  | 'pdf-compressor'
  | 'image-compressor'
  | 'perspective-crop'
  | 'image-text-enhancer'
  | 'image-to-pdf'
  | 'pdf-to-image'
  | 'word-to-pdf'
  | 'pdf-to-word'
  | 'live-scanner'
  | 'ocr'
  | 'kannada-voice'
  | 'ai-tech'
  | 'ai-support';

export interface Branch {
  id: string;
  code: string;
  name: string;
  nameKn: string;
  address: string;
  domain: string;
  queueCode: string;
  pcOnline: boolean;
}

export interface QueuedFile {
  id: string;
  name: string;
  docType: DocType;
  category: PrintCategory;
  pages: number;
  sizeBytes: number;
  paperSize: PaperSize;
  sides: PrintSides;
  pageRange: string;
  copies: number;
  dataUrl?: string;
  addedAt: string;
}

export interface PrintOrder {
  id: string;
  filesSummary: string;
  totalPages: number;
  categoryLabel: string;
  branchCode: string;
  createdAt: string;
  amount: number;
  discountApplied: number;
  status: OrderStatus;
  upiRef: string;
  items: Array<{
    name: string;
    pages: number;
    copies: number;
    paperSize: PaperSize;
    sides: PrintSides;
    category: PrintCategory;
    price: number;
  }>;
}

export interface CloudDocument {
  id: string;
  name: string;
  docType: DocType;
  pages: number;
  sizeMB: number;
  updatedLabel: string;
  subtitle: string;
  wordHtml?: string;
  sheetData?: string[][];
  slides?: Array<{ id: string; title: string; body: string; accent: string }>;
  pdfNotes?: Record<number, string>;
  dataUrl?: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'warning' | 'error';
}

export type PermissionKind = 'camera' | 'microphone';
