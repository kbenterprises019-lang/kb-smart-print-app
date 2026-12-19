import { PDFDocument, degrees } from 'pdf-lib';

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function imagesToPdfBlob(imageDataUrls: string[]): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();
  const a4Width = 595.28;
  const a4Height = 841.89;
  const margin = 24;

  for (const dataUrl of imageDataUrls) {
    const page = pdfDoc.addPage([a4Width, a4Height]);
    const isPng = dataUrl.startsWith('data:image/png');
    const bytes = dataUrlToBytes(dataUrl);
    const img = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

    const availW = a4Width - margin * 2;
    const availH = a4Height - margin * 2;
    const scale = Math.min(availW / img.width, availH / img.height, 1);
    const drawW = img.width * scale;
    const drawH = img.height * scale;

    page.drawImage(img, {
      x: (a4Width - drawW) / 2,
      y: (a4Height - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
}

export async function mergePdfFiles(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const buf = await file.arrayBuffer();
    const doc = await PDFDocument.load(buf);
    const indices = doc.getPageIndices();
    const copied = await merged.copyPages(doc, indices);
    copied.forEach((p) => merged.addPage(p));
  }
  const bytes = await merged.save();
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

export async function rotatePdfFile(file: File, angleDeg: number): Promise<Blob> {
  const buf = await file.arrayBuffer();
  const doc = await PDFDocument.load(buf);
  for (const page of doc.getPages()) {
    page.setRotation(degrees((page.getRotation().angle + angleDeg) % 360));
  }
  const bytes = await doc.save();
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

export async function getPdfPageCount(file: File): Promise<number> {
  try {
    const buf = await file.arrayBuffer();
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    return Math.max(1, doc.getPageCount());
  } catch {
    return Math.max(1, Math.round(file.size / 85000));
  }
}

export function createSampleTextPdfBlob(title: string, body: string): Blob {
  // Valid minimal text download helper for non-PDF text exports
  const content = `${title}\n${'='.repeat(Math.min(60, title.length))}\n\n${body}\n`;
  return new Blob([content], { type: 'text/plain;charset=utf-8' });
}
