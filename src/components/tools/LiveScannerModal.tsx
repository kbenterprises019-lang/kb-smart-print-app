import { useEffect, useRef, useState } from 'react';
import { X, Camera, Upload, Download, Printer, RotateCcw } from 'lucide-react';
import { imagesToPdfBlob, triggerDownload } from '../../utils/pdfUtils';

interface LiveScannerModalProps {
  open: boolean;
  onClose: () => void;
  onSendPdfToPrint: (dataUrl: string, fileName: string) => void;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning') => void;
}

export function LiveScannerModal({
  open,
  onClose,
  onSendPdfToPrint,
  onNotify,
}: LiveScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'original' | 'bw' | 'enhanced'>('enhanced');

  useEffect(() => {
    if (!open) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCaptured(null);
      setCameraError(null);
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError('Camera unavailable on this device. Upload a document photo instead.');
        }
      });

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL('image/jpeg', 0.92));
  };

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCaptured(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const getFilteredDataUrl = async (): Promise<string> => {
    if (!captured) return '';
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(captured);
        if (filterMode === 'bw') ctx.filter = 'grayscale(100%) contrast(165%) brightness(110%)';
        else if (filterMode === 'enhanced') ctx.filter = 'contrast(135%) brightness(106%) saturate(105%)';
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = captured;
    });
  };

  const handleDownloadPdf = async () => {
    const out = await getFilteredDataUrl();
    if (!out) return;
    const blob = await imagesToPdfBlob([out]);
    triggerDownload(blob, `KB_Scan_${Date.now()}.pdf`);
    onNotify('Scanned A4 PDF downloaded', 'success');
  };

  const cssFilter =
    filterMode === 'bw'
      ? 'grayscale(100%) contrast(165%) brightness(110%)'
      : filterMode === 'enhanced'
        ? 'contrast(135%) brightness(106%)'
        : 'none';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-lg rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              Live Document Scanner
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Auto-enhanced for crisp 600 DPI printing
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <input
          ref={uploadRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            handleUpload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="relative bg-black aspect-[4/3] flex items-center justify-center overflow-hidden">
          {captured ? (
            <img
              src={captured}
              alt="Scanned document preview"
              style={{ filter: cssFilter }}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          ) : cameraError ? (
            <div className="p-6 text-center flex flex-col items-center gap-3 text-white">
              <Camera className="w-8 h-8 opacity-75" aria-hidden="true" />
              <p className="text-xs text-white/85 max-w-xs">{cameraError}</p>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="min-h-10 px-4 rounded-xl bg-light-primary text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Upload Photo to Scan</span>
              </button>
            </div>
          ) : (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          )}
        </div>

        <div className="p-4 flex flex-col gap-3">
          {!captured ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={captureFrame}
                className="min-h-11 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Capture Scan</span>
              </button>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="min-h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Upload Photo</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'original', label: 'Original' },
                  { id: 'enhanced', label: 'Enhanced' },
                  { id: 'bw', label: 'B&W Crisp' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFilterMode(m.id)}
                    className={`min-h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterMode === m.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCaptured(null)}
                  className="min-h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retake</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  className="min-h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const out = await getFilteredDataUrl();
                    onSendPdfToPrint(out, `KB_Scan_${new Date().toISOString().slice(11, 16).replace(':', '')}.pdf`);
                    onClose();
                  }}
                  className="min-h-11 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
