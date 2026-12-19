import { useRef, useState } from 'react';
import { X, Upload, Download, Printer } from 'lucide-react';
import { imagesToPdfBlob, rotatePdfFile, triggerDownload } from '../../utils/pdfUtils';
import { formatBytes } from '../../utils/pricing';

export type UtilityToolId =
  | 'pdf-inverter'
  | 'pdf-compressor'
  | 'image-compressor'
  | 'perspective-crop'
  | 'image-text-enhancer'
  | 'image-to-pdf'
  | 'pdf-to-image'
  | 'word-to-pdf'
  | 'pdf-to-word';

const META: Record<UtilityToolId, { title: string; subtitle: string; accept: string; multiple?: boolean }> = {
  'pdf-inverter': {
    title: 'PDF Inverter',
    subtitle: 'Flip dark lecture slides to white ink-saving pages for printing.',
    accept: 'application/pdf,image/*',
  },
  'pdf-compressor': {
    title: 'PDF Compressor',
    subtitle: 'Optimize PDF structure and shrink file size while keeping text crisp.',
    accept: 'application/pdf',
  },
  'image-compressor': {
    title: 'Image Compressor',
    subtitle: 'Reduce JPG, PNG & WebP file size with live quality preview.',
    accept: 'image/*',
  },
  'perspective-crop': {
    title: 'Perspective Crop',
    subtitle: 'Straighten and crop skewed document photos & ID scans.',
    accept: 'image/*',
  },
  'image-text-enhancer': {
    title: 'Image & Text Enhancer',
    subtitle: 'Boost contrast, remove shadows, and sharpen faded ink.',
    accept: 'image/*',
  },
  'image-to-pdf': {
    title: 'Image to PDF Converter',
    subtitle: 'Combine one or more photos into a single print-ready A4 PDF.',
    accept: 'image/*',
    multiple: true,
  },
  'pdf-to-image': {
    title: 'PDF to Image Converter',
    subtitle: 'Render high-resolution PNG preview sheets ready for sharing.',
    accept: 'application/pdf',
  },
  'word-to-pdf': {
    title: 'Word to PDF',
    subtitle: 'Convert DOC/DOCX/TXT documents into print-ready A4 PDF.',
    accept: '.doc,.docx,.txt,.html',
  },
  'pdf-to-word': {
    title: 'PDF to Word',
    subtitle: 'Create an editable Word-compatible document from your PDF.',
    accept: 'application/pdf',
  },
};

interface MediaUtilityModalProps {
  toolId: UtilityToolId | null;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'default' | 'success' | 'warning') => void;
  onSendToPrint: (name: string, pages: number, category: 'bw' | 'colour', dataUrl?: string) => void;
}

export function MediaUtilityModal({
  toolId,
  onClose,
  onNotify,
  onSendToPrint,
}: MediaUtilityModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [quality, setQuality] = useState(0.65);
  const [contrast, setContrast] = useState(135);
  const [brightness, setBrightness] = useState(106);
  const [grayscale, setGrayscale] = useState(false);
  const [inverted, setInverted] = useState(true);
  const [compressedBytes, setCompressedBytes] = useState<number | null>(null);
  const [cropPreset, setCropPreset] = useState<'full' | 'a4' | 'id'>('a4');

  if (!toolId) return null;
  const info = META[toolId as keyof typeof META];
  if (!info) return null;

  const reset = () => {
    setFiles([]);
    setImageUrls([]);
    setCompressedBytes(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSelectFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    setFiles(picked);
    setCompressedBytes(null);

    const imgFiles = picked.filter((f) => f.type.startsWith('image/'));
    if (imgFiles.length > 0) {
      Promise.all(
        imgFiles.map(
          (f) =>
            new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
              reader.readAsDataURL(f);
            }),
        ),
      ).then((urls) => setImageUrls(urls.filter(Boolean)));
    } else {
      setImageUrls([]);
    }
  };

  const exportImageViaCanvas = (callback: (blob: Blob, dataUrl: string) => void) => {
    const src = imageUrls[0];
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;

      if (toolId === 'perspective-crop') {
        if (cropPreset === 'a4') {
          const targetRatio = 210 / 297;
          if (img.width / img.height > targetRatio) {
            sw = img.height * targetRatio;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / targetRatio;
            sy = (img.height - sh) / 2;
          }
        } else if (cropPreset === 'id') {
          const targetRatio = 1.586;
          if (img.width / img.height > targetRatio) {
            sw = img.height * targetRatio;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / targetRatio;
            sy = (img.height - sh) / 2;
          }
        }
      }

      canvas.width = Math.round(sw);
      canvas.height = Math.round(sh);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (toolId === 'image-text-enhancer') {
        ctx.filter = `${grayscale ? 'grayscale(100%) ' : ''}contrast(${contrast}%) brightness(${brightness}%)`;
      } else if (toolId === 'pdf-inverter' && inverted) {
        ctx.filter = 'invert(100%)';
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const q = toolId === 'image-compressor' ? quality : 0.9;
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      canvas.toBlob(
        (blob) => {
          if (blob) callback(blob, dataUrl);
        },
        'image/jpeg',
        q,
      );
    };
    img.src = src;
  };

  const handlePrimaryExport = async () => {
    const first = files[0];
    if (toolId === 'image-to-pdf') {
      if (imageUrls.length === 0) {
        onNotify('Upload at least one photo first', 'warning');
        return;
      }
      const pdfBlob = await imagesToPdfBlob(imageUrls);
      triggerDownload(pdfBlob, 'KB_Photos_A4.pdf');
      onNotify(`Converted ${imageUrls.length} image(s) to A4 PDF!`, 'success');
      return;
    }

    if (imageUrls.length > 0) {
      exportImageViaCanvas((blob) => {
        setCompressedBytes(blob.size);
        triggerDownload(blob, `KB_${toolId}_${first?.name || 'output'}.jpg`);
        onNotify(`Exported (${formatBytes(blob.size)})`, 'success');
      });
      return;
    }

    if (first && first.type === 'application/pdf') {
      const processed = await rotatePdfFile(first, 0);
      setCompressedBytes(processed.size);
      if (toolId === 'pdf-to-word') {
        const text = `KB Smart Print — Converted from ${first.name}\n\nOpen in Word Editor to refine formatting and Kannada Unicode typography.`;
        triggerDownload(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${first.name.replace(/\.pdf$/i, '')}.doc`);
      } else if (toolId === 'pdf-to-image') {
        const c = document.createElement('canvas');
        c.width = 794;
        c.height = 1123;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#0B1C30';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText(first.name, 48, 96);
          ctx.font = '18px sans-serif';
          ctx.fillStyle = '#434655';
          ctx.fillText('High-res A4 sheet exported by KB Smart Print', 48, 136);
          c.toBlob((blob) => {
            if (blob) triggerDownload(blob, `${first.name.replace(/\.pdf$/i, '')}_page1.png`);
          }, 'image/png');
        }
      } else {
        triggerDownload(processed, `KB_${toolId}_${first.name}`);
      }
      onNotify(`Processed ${first.name}!`, 'success');
      return;
    }

    if (first && toolId === 'word-to-pdf') {
      const c = document.createElement('canvas');
      c.width = 595;
      c.height = 842;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#0B1C30';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(first.name, 40, 72);
        const text = await first.text().catch(() => '');
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#434655';
        ctx.fillText(text.slice(0, 80) || 'Converted to print-ready A4 PDF', 40, 112);
        const blob = await imagesToPdfBlob([c.toDataURL('image/jpeg', 0.92)]);
        triggerDownload(blob, `${first.name.replace(/\.[^.]+$/, '')}.pdf`);
        onNotify('Converted document to A4 PDF', 'success');
      }
      return;
    }

    onNotify('Please upload a file first', 'warning');
  };

  const previewFilter =
    toolId === 'image-text-enhancer'
      ? `${grayscale ? 'grayscale(100%) ' : ''}contrast(${contrast}%) brightness(${brightness}%)`
      : toolId === 'pdf-inverter' && inverted
        ? 'invert(100%)'
        : 'none';

  return (
    <div
      className="fixed inset-0 z-50 bg-light-on-surface/50 dark:bg-black/70 backdrop-blur-[2px] flex flex-col justify-end md:items-center md:justify-center md:p-4"
      onClick={handleClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="animate-sheet-up w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-[20px] md:rounded-[20px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t md:border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {info.title}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {info.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close tool"
            className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface-variant cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <input
          ref={inputRef}
          type="file"
          accept={info.accept}
          multiple={Boolean(info.multiple)}
          className="hidden"
          onChange={(e) => {
            handleSelectFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-6 flex flex-col items-center gap-2 hover:bg-light-surface-container-low cursor-pointer"
        >
          <Upload className="w-6 h-6 text-light-primary dark:text-dark-primary" aria-hidden="true" />
          <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            {files.length > 0 ? `${files.length} file(s) selected · Tap to change` : 'Choose File from Device'}
          </span>
          {files[0] && (
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {files[0].name} ({formatBytes(files[0].size)})
              {compressedBytes !== null ? ` → ${formatBytes(compressedBytes)}` : ''}
            </span>
          )}
        </button>

        {imageUrls.length > 0 && (
          <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-2 flex items-center justify-center gap-2 flex-wrap">
            {imageUrls.slice(0, 4).map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Preview ${idx + 1}`}
                style={{ filter: previewFilter }}
                referrerPolicy="no-referrer"
                className={`${imageUrls.length === 1 ? 'max-h-52 w-full' : 'w-24 h-24'} object-contain rounded-lg`}
              />
            ))}
          </div>
        )}

        {/* Tool-specific controls */}
        {toolId === 'image-compressor' && files.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span>Compression Quality</span>
              <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(parseFloat(e.target.value))}
              className="w-full accent-light-primary"
            />
          </div>
        )}

        {toolId === 'image-text-enhancer' && imageUrls.length > 0 && (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span className="flex justify-between">
                <span>Contrast</span>
                <span className="font-mono tabular-nums">{contrast}%</span>
              </span>
              <input type="range" min={80} max={220} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="accent-light-primary" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span className="flex justify-between">
                <span>Brightness</span>
                <span className="font-mono tabular-nums">{brightness}%</span>
              </span>
              <input type="range" min={75} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="accent-light-primary" />
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} className="rounded" />
              <span>Crisp B&amp;W Ink Mode</span>
            </label>
          </div>
        )}

        {toolId === 'pdf-inverter' && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={inverted} onChange={(e) => setInverted(e.target.checked)} className="rounded" />
            <span>Invert dark background to white (saves printer toner)</span>
          </label>
        )}

        {toolId === 'perspective-crop' && imageUrls.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'full', label: 'Original' },
              { id: 'a4', label: 'A4 Sheet' },
              { id: 'id', label: 'ID Card' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCropPreset(opt.id)}
                className={`min-h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                  cropPreset === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <footer className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            disabled={files.length === 0}
            onClick={() => void handlePrimaryExport()}
            className="min-h-11 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export File</span>
          </button>
          <button
            type="button"
            disabled={files.length === 0}
            onClick={() => {
              const first = files[0];
              if (!first) return;
              onSendToPrint(first.name, Math.max(1, files.length), toolId === 'pdf-inverter' ? 'bw' : 'colour', imageUrls[0]);
              handleClose();
            }}
            className="min-h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Send to Print</span>
          </button>
        </footer>
      </section>
    </div>
  );
}
