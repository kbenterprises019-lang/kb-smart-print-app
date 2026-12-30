import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { openLivePortal } from './utils/livePortal';
import { isEmbeddedWorkspace, workspaceStorageKey, workspaceCommand, transferWorkspaceFile } from './utils/embeddedWorkspace';
import type {
  Branch,
  CloudDocument,
  DocType,
  Language,
  OrderStatus,
  PermissionKind,
  PhotoCombineMode,
  PhotoGridLayout,
  PrintCategory,
  PrintOrder,
  QueuedFile,
  TabId,
  ToastMessage,
  ToolId,
} from './types';
import {
  INITIAL_BRANCHES,
  INITIAL_DOCUMENTS,
  INITIAL_QUEUED_FILES,
} from './data/initialData';
import {
  calculateFilePrice,
  parsePageRangeCount,
} from './utils/pricing';
import { getPdfPageCount } from './utils/pdfUtils';
import { AppShell } from './components/AppShell';
import { ToastHost } from './components/ToastHost';
import { HomeView } from './components/views/HomeView';
import { PrintView } from './components/views/PrintView';
import { ToolsView } from './components/views/ToolsView';
import { ProfileView } from './components/views/ProfileView';
import { BranchQrModal } from './components/modals/BranchQrModal';
import { PrintOptionsSheet } from './components/modals/PrintOptionsSheet';
import { ExportShareSheet } from './components/modals/ExportShareSheet';
import { PermissionModal } from './components/modals/PermissionModal';
import { UpiPaymentModal } from './components/modals/UpiPaymentModal';
import { DrivePickerModal } from './components/modals/DrivePickerModal';
import { ReceiptModal } from './components/modals/ReceiptModal';
import { StaffAdminModal } from './components/modals/StaffAdminModal';
import { WhatsappGuideModal } from './components/modals/WhatsappGuideModal';
import { PdfOpenPopup, type PdfOpenTarget } from './components/modals/PdfOpenPopup';
import { PdfEditorView } from './components/editors/PdfEditorView';
import { PdfReaderModal } from './components/editors/PdfReaderModal';
import { WordEditorView } from './components/editors/WordEditorView';
import { ExcelEditorView } from './components/editors/ExcelEditorView';
import { PptEditorView } from './components/editors/PptEditorView';
import { AiAssistantModal } from './components/tools/AiAssistantModal';
import { KannadaVoiceModal } from './components/tools/KannadaVoiceModal';
import { LiveScannerModal } from './components/tools/LiveScannerModal';
import { OcrModal } from './components/tools/OcrModal';
import { MediaUtilityModal, type UtilityToolId } from './components/tools/MediaUtilityModal';

const STORAGE_KEY = workspaceStorageKey('kb_smart_print_release_v1');
const archiveOnly = isEmbeddedWorkspace && new URLSearchParams(location.search).get('archive') === '1';

interface PersistedState {
  lang: Language;
  darkMode: boolean;
  notificationsEnabled: boolean;
  alwaysReadPdf: boolean;
  branchId: string;
  branches: Branch[];
  queuedFiles: QueuedFile[];
  orders: PrintOrder[];
  documents: CloudDocument[];
  photoCombineMode: PhotoCombineMode;
  photoGridLayout: PhotoGridLayout;
}

function detectDocType(name: string): DocType {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.doc') || lower.endsWith('.docx') || lower.endsWith('.txt')) return 'word';
  if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return 'excel';
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) return 'ppt';
  return 'image';
}

function loadState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedState>) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(() => loadState(), []);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [lang, setLang] = useState<Language>(saved.lang === 'kn' ? 'kn' : 'en');
  const [darkMode, setDarkMode] = useState<boolean>(Boolean(saved.darkMode));
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    saved.notificationsEnabled !== undefined ? saved.notificationsEnabled : true,
  );
  const [alwaysReadPdf, setAlwaysReadPdf] = useState<boolean>(Boolean(saved.alwaysReadPdf));
  const alwaysReadPdfRef = useRef(alwaysReadPdf);
  useEffect(() => {
    alwaysReadPdfRef.current = alwaysReadPdf;
  }, [alwaysReadPdf]);

  const [branches, setBranches] = useState<Branch[]>(
    Array.isArray(saved.branches) && saved.branches.length > 0 ? saved.branches : INITIAL_BRANCHES,
  );
  const [branchId, setBranchId] = useState<string>(saved.branchId || INITIAL_BRANCHES[0].id);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>(
    Array.isArray(saved.queuedFiles) ? saved.queuedFiles : (isEmbeddedWorkspace ? [] : INITIAL_QUEUED_FILES),
  );
  const [orders, setOrders] = useState<PrintOrder[]>(
    isEmbeddedWorkspace && Array.isArray(saved.orders) ? saved.orders : [],
  );
  const [documents, setDocuments] = useState<CloudDocument[]>(
    Array.isArray(saved.documents) ? saved.documents : (isEmbeddedWorkspace ? [] : INITIAL_DOCUMENTS),
  );
  const [photoCombineMode, setPhotoCombineMode] = useState<PhotoCombineMode>(
    saved.photoCombineMode || 'combine',
  );
  const [photoGridLayout, setPhotoGridLayout] = useState<PhotoGridLayout>(
    saved.photoGridLayout || 'Auto-fit',
  );

  // Promo & checkout state
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);

  // Full-screen editors
  const [activeEditor, setActiveEditor] = useState<{
    type: 'pdf' | 'word' | 'excel' | 'ppt';
    docId: string;
  } | null>(null);

  // Modals / Popups
  const [branchQrOpen, setBranchQrOpen] = useState(false);
  const [orderQrTarget, setOrderQrTarget] = useState<PrintOrder | null>(null);
  const [editingOptionsFile, setEditingOptionsFile] = useState<QueuedFile | null>(null);
  const [driveOpen, setDriveOpen] = useState<PrintCategory | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<PrintOrder | null>(null);
  const [staffOpen, setStaffOpen] = useState(false);
  const [whatsappGuideOpen, setWhatsappGuideOpen] = useState(false);

  // Export & Share sheet
  const [exportSheet, setExportSheet] = useState<{
    fileName: string;
    onDownload: () => void;
    docRef?: CloudDocument;
  } | null>(null);

  // Permissions & Native Tool Modals
  const [permissionRequest, setPermissionRequest] = useState<{
    kind: PermissionKind;
    onGranted: () => void;
  } | null>(null);
  const [grantedCamera, setGrantedCamera] = useState(false);
  const [grantedMic, setGrantedMic] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [aiMode, setAiMode] = useState<'tech' | 'support' | null>(null);
  const [utilityTool, setUtilityTool] = useState<UtilityToolId | null>(null);

  // Phone-style PDF open chooser & distraction-free Reading Mode
  const [pdfOpenTarget, setPdfOpenTarget] = useState<PdfOpenTarget | null>(null);
  const [readingPdf, setReadingPdf] = useState<{ doc: CloudDocument; blobUrl?: string } | null>(null);
  const [pdfBlobUrls, setPdfBlobUrls] = useState<Record<string, string>>({});
  const pdfBlobUrlsRef = useRef<Record<string, string>>({});
  const workspacePrintFiles = useRef<Record<string, File>>({});
  useEffect(() => {
    pdfBlobUrlsRef.current = pdfBlobUrls;
  }, [pdfBlobUrls]);
  useEffect(() => {
    return () => {
      Object.values(pdfBlobUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        lang,
        darkMode,
        notificationsEnabled,
        alwaysReadPdf,
        branchId,
        branches,
        queuedFiles,
        orders,
        documents,
        photoCombineMode,
        photoGridLayout,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota warnings
    }
  }, [
    lang,
    darkMode,
    notificationsEnabled,
    alwaysReadPdf,
    branchId,
    branches,
    queuedFiles,
    orders,
    documents,
    photoCombineMode,
    photoGridLayout,
  ]);

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === branchId) || branches[0],
    [branches, branchId],
  );

  const subtotal = useMemo(
    () => queuedFiles.reduce((acc, f) => acc + calculateFilePrice(f), 0),
    [queuedFiles],
  );
  const discountAmount = appliedPromo === 'KBSTUDY10' ? subtotal * 0.1 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount);

  const registerPdfFile = useCallback(async (file: File, fromDevice = true) => {
    const pages = await getPdfPageCount(file);
    const sizeMB = Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(1)));
    const blobUrl = URL.createObjectURL(file);
    const docId = `doc-pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newDoc: CloudDocument = {
      id: docId,
      name: file.name,
      docType: 'pdf',
      pages,
      sizeMB,
      updatedLabel: fromDevice ? 'Opened from device' : 'Uploaded just now',
      subtitle: `${pages} ${pages === 1 ? 'page' : 'pages'} · ${sizeMB} MB PDF`,
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setPdfBlobUrls((prev) => ({ ...prev, [docId]: blobUrl, [file.name]: blobUrl }));
    return { doc: newDoc, blobUrl, sizeLabel: `${sizeMB} MB PDF` };
  }, []);

  const triggerPdfOpen = useCallback(
    (doc: CloudDocument, options?: { blobUrl?: string; sizeLabel?: string; fromDevice?: boolean; forcePopup?: boolean }) => {
      const resolvedBlob = options?.blobUrl || pdfBlobUrlsRef.current[doc.id] || pdfBlobUrlsRef.current[doc.name];
      const sizeLabel = options?.sizeLabel || `${doc.sizeMB.toFixed(1)} MB PDF`;
      if (alwaysReadPdfRef.current && !options?.forcePopup) {
        setReadingPdf({ doc, blobUrl: resolvedBlob });
        return;
      }
      setPdfOpenTarget({
        doc,
        blobUrl: resolvedBlob,
        sizeLabel,
        fromDevice: options?.fromDevice,
      });
    },
    [],
  );

  // Register OS file handler launchQueue for opening .pdf files from phone
  useEffect(() => {
    const win = window as unknown as {
      launchQueue?: {
        setConsumer: (
          consumer: (launchParams: {
            files?: Array<{ getFile: () => Promise<File> }>;
          }) => void,
        ) => void;
      };
    };
    if (!win.launchQueue?.setConsumer) return;
    win.launchQueue.setConsumer((launchParams) => {
      if (!launchParams.files || launchParams.files.length === 0) return;
      void (async () => {
        try {
          const handle = launchParams.files![0];
          const file = await handle.getFile();
          const { doc, blobUrl, sizeLabel } = await registerPdfFile(file, true);
          triggerPdfOpen(doc, { blobUrl, sizeLabel, fromDevice: true });
        } catch {
          notify('Could not open the selected PDF file', 'error');
        }
      })();
    });
  }, [registerPdfFile, triggerPdfOpen]);

  const handleUploadFiles = async (fileList: FileList | null, category: PrintCategory = 'bw') => {
    if (!fileList || fileList.length === 0) return;
    const additions: QueuedFile[] = [];
    const newBlobs: Record<string, string> = {};

    for (const file of Array.from(fileList)) {
      const docType = detectDocType(file.name);
      const pages =
        docType === 'pdf'
          ? await getPdfPageCount(file)
          : docType === 'image'
            ? 1
            : Math.max(1, Math.round(file.size / 65000));

      const qfId = `qf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (isEmbeddedWorkspace) workspacePrintFiles.current[qfId] = file;
      if (docType === 'pdf') {
        const blobUrl = URL.createObjectURL(file);
        newBlobs[qfId] = blobUrl;
        newBlobs[file.name] = blobUrl;
      }

      additions.push({
        id: qfId,
        name: file.name,
        docType,
        category,
        pages,
        sizeBytes: file.size,
        paperSize: 'A4',
        sides: docType === 'image' ? 'single' : 'double',
        pageRange: pages === 1 ? '1' : `All (1–${pages})`,
        copies: 1,
        addedAt: 'Just now',
      });
    }

    if (Object.keys(newBlobs).length > 0) {
      setPdfBlobUrls((prev) => ({ ...prev, ...newBlobs }));
    }

    setQueuedFiles((prev) => [...additions, ...prev]);
    setActiveTab('print');
    notify(
      additions.length === 1
        ? `Added ${additions[0].name} to ${category === 'bw' ? 'B&W' : 'Colour'} queue`
        : `Added ${additions.length} files to Print Studio`,
      'success',
    );
  };

  const handleSendDocToPrint = (doc: CloudDocument, category: PrintCategory = 'bw') => {
    if (archiveOnly) { void workspaceCommand('pick'); return; }
    const newItem: QueuedFile = {
      id: `qf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: doc.name,
      docType: doc.docType,
      category,
      pages: doc.pages,
      sizeBytes: Math.round(doc.sizeMB * 1024 * 1024),
      paperSize: 'A4',
      sides: doc.pages > 1 ? 'double' : 'single',
      pageRange: doc.pages === 1 ? '1' : `All (1–${doc.pages})`,
      copies: 1,
      addedAt: 'Just now',
    };
    if (isEmbeddedWorkspace) {
      const url = pdfBlobUrlsRef.current[doc.id] || pdfBlobUrlsRef.current[doc.name];
      if (url) void fetch(url).then(r => r.blob()).then(blob => {
        workspacePrintFiles.current[newItem.id] = new File([blob], doc.name, { type: blob.type });
      }).catch(() => notify('Re-select the original file before printing.', 'warning'));
    }
    setQueuedFiles((prev) => [newItem, ...prev]);
    setActiveEditor(null);
    setActiveTab('print');
    notify(`Sent ${doc.name} to Print Studio`, 'success');
  };

  const requestCameraScanner = () => {
    if (grantedCamera) {
      setScannerOpen(true);
    } else {
      setPermissionRequest({
        kind: 'camera',
        onGranted: () => {
          setGrantedCamera(true);
          setPermissionRequest(null);
          setScannerOpen(true);
        },
      });
    }
  };

  const requestVoiceTyping = () => {
    if (grantedMic) {
      setVoiceOpen(true);
    } else {
      setPermissionRequest({
        kind: 'microphone',
        onGranted: () => {
          setGrantedMic(true);
          setPermissionRequest(null);
          setVoiceOpen(true);
        },
      });
    }
  };

  const handleOpenTool = (toolId: ToolId, specificDoc?: CloudDocument) => {
    if (isEmbeddedWorkspace && ['pdf-editor','word-editor','excel-editor','ppt-editor'].includes(toolId) && !specificDoc && !documents.some(d => d.docType === ({'pdf-editor':'pdf','word-editor':'word','excel-editor':'excel','ppt-editor':'ppt'} as Record<string,string>)[toolId])) {
      notify('Open a document first. The advanced format editors require the native integration update.', 'warning');
      return;
    }
    if (toolId === 'pdf-editor') {
      const target = specificDoc || documents.find((d) => d.docType === 'pdf') || documents[0];
      if (specificDoc) {
        triggerPdfOpen(target);
      } else {
        setActiveEditor({ type: 'pdf', docId: target.id });
      }
      return;
    }
    if (toolId === 'word-editor') {
      const target = specificDoc || documents.find((d) => d.docType === 'word') || documents[0];
      setActiveEditor({ type: 'word', docId: target.id });
      return;
    }
    if (toolId === 'excel-editor') {
      const target = specificDoc || documents.find((d) => d.docType === 'excel') || documents[0];
      setActiveEditor({ type: 'excel', docId: target.id });
      return;
    }
    if (toolId === 'ppt-editor') {
      const target = specificDoc || documents.find((d) => d.docType === 'ppt') || documents[0];
      setActiveEditor({ type: 'ppt', docId: target.id });
      return;
    }
    if (toolId === 'live-scanner') {
      requestCameraScanner();
      return;
    }
    if (toolId === 'kannada-voice') {
      requestVoiceTyping();
      return;
    }
    if (toolId === 'ocr') {
      setOcrOpen(true);
      return;
    }
    if (toolId === 'ai-tech') {
      setAiMode('tech');
      return;
    }
    if (toolId === 'ai-support') {
      setAiMode('support');
      return;
    }
    setUtilityTool(toolId);
  };

  const handleCreateWordFromText = (text: string) => {
    const newDoc: CloudDocument = {
      id: `doc-${Date.now()}`,
      name: `Kannada_Note_${new Date().toISOString().slice(5, 10)}.docx`,
      docType: 'word',
      pages: 1,
      sizeMB: 0.1,
      updatedLabel: 'Just now',
      subtitle: '1 page · Kannada Unicode',
      wordHtml: `<h2>Extracted / Voice Note</h2><p>${text.replace(/\n/g, '</p><p>')}</p>`,
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setActiveEditor({ type: 'word', docId: newDoc.id });
    notify('Opened text in Word Editor', 'success');
  };

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      notify('Enter a promo code (try KBSTUDY10)', 'warning');
      return;
    }
    if (code === 'KBSTUDY10') {
      setAppliedPromo('KBSTUDY10');
      notify('Applied KBSTUDY10 — 10% discount active!', 'success');
    } else {
      setAppliedPromo(null);
      notify(`Promo code "${code}" not recognized. Try KBSTUDY10.`, 'error');
    }
  };

  const handleOpenLiveCheckout = () => {
    setCheckoutOpen(false);
    if (isEmbeddedWorkspace) {
      if (queuedFiles.length !== 1) { notify('Native print accepts one document per order. Select one file in Print Studio or open the native reader.', 'warning'); return; }
      const file = workspacePrintFiles.current[queuedFiles[0].id];
      if (!file) { void workspaceCommand('pick'); return; }
      void transferWorkspaceFile(file, 'print').catch(e => notify(String(e), 'error'));
      return;
    }
    void openLivePortal('print', activeBranch.code).catch(() =>
      notify('Could not open the live print website.', 'error'));
  };

  const handleToggleBranchPc = (targetId: string) => {
    setBranches((prev) =>
      prev.map((b) => (b.id === targetId ? { ...b, pcOnline: !b.pcOnline } : b)),
    );
  };

  const handleAdvanceOrder = (orderId: string, nextStatus: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
    notify(`Order ${orderId} updated to ${nextStatus}`, 'success');
  };

  // Active full-screen editor render
  if (activeEditor) {
    const doc = documents.find((d) => d.id === activeEditor.docId) || documents[0];
    if (activeEditor.type === 'pdf') {
      return (
        <>
          <PdfEditorView
            doc={doc}
            onBack={() => setActiveEditor(null)}
            onSaveNotes={(docId, notes) =>
              setDocuments((prev) =>
                prev.map((d) =>
                  d.id === docId ? { ...d, pdfNotes: notes, updatedLabel: 'Saved just now' } : d,
                ),
              )
            }
            onOpenExport={(fileName, onDownload) =>
              setExportSheet({ fileName, onDownload, docRef: doc })
            }
            onSendToPrint={(d) => handleSendDocToPrint(d)}
            onNotify={notify}
          />
          <ExportShareSheet
            open={Boolean(exportSheet)}
            fileName={exportSheet?.fileName || doc.name}
            onClose={() => setExportSheet(null)}
            onDownload={() => exportSheet?.onDownload()}
            onSaveCloud={() => notify('Saved latest copy to KB Cloud Storage', 'success')}
            onShare={async () => {
              const text = `Check out ${doc.name} on KB Smart Print (${activeBranch.domain})`;
              if (navigator.share) {
                try {
                  await navigator.share({ title: doc.name, text });
                  return;
                } catch {
                  // fall through
                }
              }
              try {
                await navigator.clipboard.writeText(text);
                notify('Share link copied for WhatsApp!', 'success');
              } catch {
                notify(text, 'default');
              }
            }}
            onSendToPrint={() => {
              if (exportSheet?.docRef) handleSendDocToPrint(exportSheet.docRef);
            }}
          />
          <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </>
      );
    }

    if (activeEditor.type === 'word') {
      return (
        <>
          <WordEditorView
            doc={doc}
            onBack={() => setActiveEditor(null)}
            onSaveHtml={(docId, html) =>
              setDocuments((prev) =>
                prev.map((d) =>
                  d.id === docId ? { ...d, wordHtml: html, updatedLabel: 'Saved just now' } : d,
                ),
              )
            }
            onOpenExport={(fileName, onDownload) =>
              setExportSheet({ fileName, onDownload, docRef: doc })
            }
            onSendToPrint={(d) => handleSendDocToPrint(d)}
            onNotify={notify}
          />
          <ExportShareSheet
            open={Boolean(exportSheet)}
            fileName={exportSheet?.fileName || doc.name}
            onClose={() => setExportSheet(null)}
            onDownload={() => exportSheet?.onDownload()}
            onSaveCloud={() => notify('Saved latest copy to KB Cloud Storage', 'success')}
            onShare={() => notify('Document link copied for WhatsApp sharing', 'success')}
            onSendToPrint={() => {
              if (exportSheet?.docRef) handleSendDocToPrint(exportSheet.docRef);
            }}
          />
          <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </>
      );
    }

    if (activeEditor.type === 'excel') {
      return (
        <>
          <ExcelEditorView
            doc={doc}
            onBack={() => setActiveEditor(null)}
            onSaveSheet={(docId, data) =>
              setDocuments((prev) =>
                prev.map((d) =>
                  d.id === docId ? { ...d, sheetData: data, updatedLabel: 'Saved just now' } : d,
                ),
              )
            }
            onSendToPrint={(d) => handleSendDocToPrint(d)}
            onNotify={notify}
          />
          <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </>
      );
    }

    return (
      <>
        <PptEditorView
          doc={doc}
          onBack={() => setActiveEditor(null)}
          onSaveSlides={(docId, slides) =>
            setDocuments((prev) =>
              prev.map((d) =>
                d.id === docId
                  ? { ...d, slides, pages: slides.length, updatedLabel: 'Saved just now' }
                  : d,
              ),
            )
          }
          onSendToPrint={(d) => handleSendDocToPrint(d)}
          onNotify={notify}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  if (archiveOnly) {
    return (
      <main className="max-w-2xl mx-auto p-5 space-y-4 min-h-screen bg-light-surface text-light-on-surface">
        <h1 className="text-xl font-bold">Previously saved workspace files</h1>
        <p className="text-sm">These are local files and drafts from the previous workspace. Your account Cloud Drive remains in the main app.</p>
        {documents.length === 0 && queuedFiles.length === 0 && <p>No previously saved workspace files.</p>}
        {documents.map(doc => (
          <article key={doc.id} className="p-4 bg-white border rounded-xl flex items-center justify-between gap-2">
            <span className="min-w-0 break-words">{doc.name}</span>
            <button type="button" className="border rounded-lg px-3 py-2 shrink-0" onClick={() => {
              if (doc.docType === 'image') { void workspaceCommand('pick'); return; }
              const type=doc.docType === 'excel' ? 'excel' : doc.docType === 'ppt' ? 'ppt' : doc.docType === 'word' ? 'word' : 'pdf';
              setActiveEditor({type,docId:doc.id});
            }}>Open</button>
          </article>
        ))}
        {queuedFiles.length > 0 && <h2 className="font-semibold">Previously queued drafts</h2>}
        {queuedFiles.map(file => <article key={file.id} className="p-4 border rounded-xl"><p>{file.name}</p><button type="button" className="mt-2 border rounded-lg px-3 py-2" onClick={() => void workspaceCommand('pick')}>Choose original file to print</button></article>)}
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </main>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      lang={lang}
      onToggleLang={() => setLang((l) => (l === 'en' ? 'kn' : 'en'))}
      darkMode={darkMode}
      onToggleDark={() => setDarkMode((d) => !d)}
      branch={activeBranch}
      onOpenBranchQr={() => setBranchQrOpen(true)}
      cartCount={queuedFiles.length}
      activeOrderCount={orders.filter((o) => o.status !== 'completed').length}
    >
      {activeTab === 'home' && (
        <HomeView
          lang={lang}
          branch={activeBranch}
          documents={documents}
          onUploadFiles={(files) => void handleUploadFiles(files, 'bw')}
          onScanDoc={requestCameraScanner}
          onOpenDrive={() => setDriveOpen('bw')}
          onOpenTool={handleOpenTool}
          onSendDocToPrint={(doc) => handleSendDocToPrint(doc)}
          onViewAllDocs={() => setDriveOpen('bw')}
          onApplyPromoFromHome={(code) => {
            setPromoCode(code);
            setAppliedPromo(code);
            setActiveTab('print');
            notify(`Applied ${code} (10% off) in Print Studio`, 'success');
          }}
        />
      )}

      {activeTab === 'print' && (
        <PrintView
          lang={lang}
          branch={activeBranch}
          queuedFiles={queuedFiles}
          photoCombineMode={photoCombineMode}
          photoGridLayout={photoGridLayout}
          promoCode={promoCode}
          appliedPromo={appliedPromo}
          onSetPhotoCombineMode={setPhotoCombineMode}
          onSetPhotoGridLayout={setPhotoGridLayout}
          onUploadFiles={(files, category) => void handleUploadFiles(files, category)}
          onOpenDrive={(category) => setDriveOpen(category)}
          onEditOptions={(file) => setEditingOptionsFile(file)}
          onPreviewFile={(file) => {
            if (file.docType === 'pdf') {
              const existing = documents.find((d) => d.name === file.name);
              const sizeMB = Math.max(0.1, Number((file.sizeBytes / (1024 * 1024)).toFixed(1)));
              const docForPreview: CloudDocument = existing || {
                id: file.id,
                name: file.name,
                docType: 'pdf',
                pages: file.pages,
                sizeMB,
                updatedLabel: file.addedAt,
                subtitle: `${file.pages} ${file.pages === 1 ? 'page' : 'pages'} · ${sizeMB} MB PDF`,
              };
              const blobUrl = pdfBlobUrls[file.id] || pdfBlobUrls[file.name];
              triggerPdfOpen(docForPreview, { blobUrl, sizeLabel: `${sizeMB} MB PDF`, fromDevice: Boolean(blobUrl) });
              return;
            }
            const existing = documents.find((d) => d.name === file.name);
            handleOpenTool(
              file.docType === 'word'
                ? 'word-editor'
                : file.docType === 'excel'
                  ? 'excel-editor'
                  : 'ppt-editor',
              existing,
            );
          }}
          onRemoveFile={(fileId) => {
            delete workspacePrintFiles.current[fileId];
            setQueuedFiles((prev) => prev.filter((f) => f.id !== fileId));
            notify('Removed file from print queue', 'default');
          }}
          onSetPromoCode={setPromoCode}
          onApplyPromo={handleApplyPromo}
          onOpenCheckout={() => setCheckoutOpen(true)}
        />
      )}

      {activeTab === 'orders' && (
        <section className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 space-y-3">
          <h2 className="text-xl font-bold">Live order tracking</h2>
          <p className="text-sm">Track real orders on the official KB Smart Print website. Local demo orders are disabled.</p>
          <button type="button" className="rounded-xl bg-light-primary text-white px-4 py-3 font-semibold"
            onClick={() => { void openLivePortal('track').catch(() => notify('Could not open order tracking.', 'error')); }}>
            Track my order
          </button>
        </section>
      )}

      {activeTab === 'tools' && <ToolsView lang={lang} onOpenTool={(toolId) => handleOpenTool(toolId)} />}

      {activeTab === 'profile' && (
        <ProfileView
          lang={lang}
          darkMode={darkMode}
          notificationsEnabled={notificationsEnabled}
          alwaysReadPdf={alwaysReadPdf}
          branch={activeBranch}
          documents={documents}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'kn' : 'en'))}
          onToggleDark={() => setDarkMode((d) => !d)}
          onToggleNotifications={() => {
            setNotificationsEnabled((prev) => {
              notify(!prev ? 'Order alerts enabled' : 'Order alerts muted', 'default');
              return !prev;
            });
          }}
          onToggleAlwaysReadPdf={() => {
            setAlwaysReadPdf((prev) => {
              notify(
                !prev
                  ? 'PDFs will now open directly in Reading Mode'
                  : 'PDF open chooser popup enabled',
                'success',
              );
              return !prev;
            });
          }}
          onPreviewPdfPopup={() => {
            const target = documents.find((d) => d.docType === 'pdf') || documents[0];
            if(target)triggerPdfOpen(target, { fromDevice: true, forcePopup: true });
            else notify('Open a PDF first.', 'warning');
          }}
          onOpenBranchQr={() => setBranchQrOpen(true)}
          onOpenCloudDocs={() => setDriveOpen('bw')}
          onOpenWhatsappGuide={() => setWhatsappGuideOpen(true)}
          onOpenTool={(toolId) => handleOpenTool(toolId)}
          onOpenStaffPanel={() => { void openLivePortal('admin').catch(() => notify('Could not open the staff website.', 'error')); }}
          embeddedWorkspace={isEmbeddedWorkspace}
          accountLogin={isEmbeddedWorkspace ? new URLSearchParams(location.search).get('login') || '' : undefined}
          onSignOut={() => isEmbeddedWorkspace ? void workspaceCommand('logout') : notify('Account synced locally. Signed out from session preview.', 'default')}
        />
      )}

      {/* Branch QR Modal */}
      <BranchQrModal
        open={branchQrOpen}
        onClose={() => setBranchQrOpen(false)}
        branch={activeBranch}
        branches={branches}
        onSelectBranch={setBranchId}
        onNotify={notify}
        lang={lang}
      />

      {/* Order Pickup QR Modal */}
      <BranchQrModal
        open={Boolean(orderQrTarget)}
        onClose={() => setOrderQrTarget(null)}
        branch={activeBranch}
        branches={branches}
        onSelectBranch={setBranchId}
        onNotify={notify}
        lang={lang}
        customTitle="Counter Pickup QR"
        customCode={orderQrTarget?.id}
        customSubtitle={
          orderQrTarget
            ? `${orderQrTarget.filesSummary} · ${orderQrTarget.branchCode}`
            : undefined
        }
      />

      {/* Print Options Bottom Sheet */}
      <PrintOptionsSheet
        file={editingOptionsFile}
        onClose={() => setEditingOptionsFile(null)}
        onSave={(fileId, updates) => {
          setQueuedFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, ...updates } : f)));
          notify('Print options updated', 'success');
        }}
      />

      {/* Drive & Cloud Documents Picker */}
      <DrivePickerModal
        open={Boolean(driveOpen)}
        targetCategory={driveOpen || 'bw'}
        cloudDocs={documents}
        onClose={() => setDriveOpen(null)}
        onPickCloudDoc={(doc) => handleSendDocToPrint(doc, driveOpen || 'bw')}
        onPickSample={(item) => {
          const cat = driveOpen || 'bw';
          setQueuedFiles((prev) => [
            {
              id: `qf-${Date.now()}`,
              name: item.name,
              docType: item.docType,
              category: cat,
              pages: item.pages,
              sizeBytes: item.sizeBytes,
              paperSize: 'A4',
              sides: item.pages > 1 ? 'double' : 'single',
              pageRange: item.pages === 1 ? '1' : `All (1–${item.pages})`,
              copies: 1,
              addedAt: 'From Drive',
            },
            ...prev,
          ]);
          setActiveTab('print');
          notify(`Imported ${item.name} from Google Drive`, 'success');
        }}
      />

      {/* Verified UPI Checkout Modal */}
      <UpiPaymentModal
        open={checkoutOpen}
        amount={grandTotal}
        branch={activeBranch}
        fileCount={queuedFiles.length}
        onClose={() => setCheckoutOpen(false)}
        onOpenLiveCheckout={handleOpenLiveCheckout}
      />

      {/* Receipt Modal */}
      <ReceiptModal order={receiptTarget} onClose={() => setReceiptTarget(null)} />

      {/* Staff & Admin Console */}
      {!isEmbeddedWorkspace && <StaffAdminModal
        open={staffOpen}
        branch={activeBranch}
        orders={orders}
        onClose={() => setStaffOpen(false)}
        onToggleBranchPc={handleToggleBranchPc}
        onAdvanceOrderStatus={handleAdvanceOrder}
      />}

      {/* WhatsApp Direct Print Guide */}
      <WhatsappGuideModal
        open={whatsappGuideOpen}
        branch={activeBranch}
        onClose={() => setWhatsappGuideOpen(false)}
        onCopyLink={async () => {
          const url = `https://${activeBranch.domain}`;
          try {
            await navigator.clipboard.writeText(url);
            notify(`Copied ${url}`, 'success');
          } catch {
            notify(url, 'default');
          }
          setWhatsappGuideOpen(false);
        }}
      />

      {/* Permission Modal (Camera / Mic) */}
      <PermissionModal
        kind={permissionRequest?.kind || null}
        onAllow={() => permissionRequest?.onGranted()}
        onDeny={() => setPermissionRequest(null)}
      />

      {/* Live Document Scanner */}
      <LiveScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onNotify={notify}
        onSendPdfToPrint={(_dataUrl, fileName) => {
          setQueuedFiles((prev) => [
            {
              id: `qf-scan-${Date.now()}`,
              name: fileName,
              docType: 'pdf',
              category: 'bw',
              pages: 1,
              sizeBytes: 420_000,
              paperSize: 'A4',
              sides: 'single',
              pageRange: '1',
              copies: 1,
              addedAt: 'Scanned just now',
            },
            ...prev,
          ]);
          setActiveTab('print');
          notify(`Added scan ${fileName} to Print Studio`, 'success');
        }}
      />

      {/* Kannada Voice Typing */}
      <KannadaVoiceModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onExportToWord={handleCreateWordFromText}
        onNotify={notify}
      />

      {/* OCR Modal */}
      <OcrModal
        open={ocrOpen}
        onClose={() => setOcrOpen(false)}
        onOpenInWord={handleCreateWordFromText}
        onNotify={notify}
      />

      {/* AI Technical Assistant / Customer Support */}
      <AiAssistantModal mode={aiMode} onClose={() => setAiMode(null)} />

      {/* Utility Tools (Compress, Crop, Enhance, Invert, Convert) */}
      <MediaUtilityModal
        toolId={utilityTool}
        onClose={() => setUtilityTool(null)}
        onNotify={notify}
        onSendToPrint={(name, pages, category) => {
          setQueuedFiles((prev) => [
            {
              id: `qf-util-${Date.now()}`,
              name,
              docType: detectDocType(name),
              category,
              pages,
              sizeBytes: 512_000,
              paperSize: 'A4',
              sides: pages > 1 ? 'double' : 'single',
              pageRange: pages === 1 ? '1' : `All (1–${pages})`,
              copies: 1,
              addedAt: 'Just now',
            },
            ...prev,
          ]);
          setActiveTab('print');
          notify(`Sent ${name} to Print Studio`, 'success');
        }}
      />

      {/* Phone-style PDF Open Chooser Popup */}
      <PdfOpenPopup
        target={pdfOpenTarget}
        lang={lang}
        alwaysReadPdf={alwaysReadPdf}
        onToggleAlwaysRead={(next) => {
          setAlwaysReadPdf(next);
          notify(
            next
              ? 'Future PDFs will open straight in Reading Mode'
              : 'Chooser popup enabled for PDFs',
            'default',
          );
        }}
        onRead={(target) => {
          setPdfOpenTarget(null);
          setReadingPdf({ doc: target.doc, blobUrl: target.blobUrl });
        }}
        onEdit={(target) => {
          setPdfOpenTarget(null);
          setActiveEditor({ type: 'pdf', docId: target.doc.id });
        }}
        onPrint={(target) => {
          setPdfOpenTarget(null);
          handleSendDocToPrint(target.doc);
        }}
        onClose={() => setPdfOpenTarget(null)}
      />

      {/* Distraction-free PDF Reading Mode */}
      <PdfReaderModal
        doc={readingPdf?.doc || null}
        blobUrl={readingPdf?.blobUrl}
        onClose={() => setReadingPdf(null)}
        onEdit={(doc) => {
          setReadingPdf(null);
          setActiveEditor({ type: 'pdf', docId: doc.id });
        }}
        onPrint={(doc) => {
          setReadingPdf(null);
          handleSendDocToPrint(doc);
        }}
        onPickLocalPdf={(file) => {
          void (async () => {
            const { doc, blobUrl } = await registerPdfFile(file, true);
            setReadingPdf({ doc, blobUrl });
            notify(`Opened ${file.name} in Reading Mode`, 'success');
          })();
        }}
      />

      <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </AppShell>
  );
}


