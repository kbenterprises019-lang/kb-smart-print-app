import type { QueuedFile } from '../types';

export function parsePageRangeCount(range: string, totalPages: number): number {
  const cleaned = range.trim().toLowerCase();
  if (!cleaned || cleaned.startsWith('all')) return Math.max(1, totalPages);

  const pages = new Set<number>();
  const parts = cleaned.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (match) {
      const start = Math.max(1, Math.min(totalPages, parseInt(match[1], 10)));
      const end = Math.max(1, Math.min(totalPages, parseInt(match[2], 10)));
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let i = lo; i <= hi; i++) pages.add(i);
    } else if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n >= 1 && n <= totalPages) pages.add(n);
    }
  }
  return pages.size > 0 ? pages.size : Math.max(1, totalPages);
}

export function calculateFilePrice(file: QueuedFile): number {
  const effectivePages = parsePageRangeCount(file.pageRange, file.pages);
  // Matches Stitch Print HTML: Semester_Project_Report.pdf (42 pg, A4, double-sided, 1 copy) = ₹42.00
  const baseRatePerPage =
    file.category === 'bw'
      ? file.sides === 'double'
        ? 1.0
        : 2.0
      : file.sides === 'double'
        ? 8.0
        : 10.0;
  const sizeMultiplier = file.paperSize === 'A3' ? 2.0 : 1.0;
  return Number((effectivePages * baseRatePerPage * sizeMultiplier * file.copies).toFixed(2));
}

export function formatINR(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function generateOrderId(): string {
  const suffix = Math.floor(4900 + Math.random() * 4999);
  return `KBP-2026-${suffix}`;
}

export function generateUpiRef(): string {
  const digits = Math.floor(1000000000 + Math.random() * 8999999999);
  return `UPI-${digits}`;
}
