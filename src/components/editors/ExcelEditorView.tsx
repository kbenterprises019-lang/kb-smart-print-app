import { useState } from 'react';
import { ArrowLeft, Printer, Save, Download, Plus } from 'lucide-react';
import type { CloudDocument } from '../../types';
import { triggerDownload } from '../../utils/pdfUtils';

interface ExcelEditorViewProps {
  doc: CloudDocument;
  onBack: () => void;
  onSaveSheet: (docId: string, data: string[][]) => void;
  onSendToPrint: (doc: CloudDocument) => void;
  onNotify: (msg: string, tone?: 'default' | 'success') => void;
}

function colLetter(idx: number): string {
  return String.fromCharCode(65 + idx);
}

function parseRef(ref: string): [number, number] | null {
  const m = ref.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
  if (!m) return null;
  const col = m[1].charCodeAt(0) - 65;
  const row = parseInt(m[2], 10) - 1;
  return [row, col];
}

function evaluateCell(raw: string, grid: string[][], depth = 0): string {
  if (!raw.startsWith('=') || depth > 5) return raw;
  const expr = raw.slice(1).trim().toUpperCase();

  const readNum = (r: number, c: number) => {
    const cellVal = grid[r]?.[c] ?? '';
    const evaled = cellVal.startsWith('=') ? evaluateCell(cellVal, grid, depth + 1) : cellVal;
    const n = parseFloat(evaled);
    return Number.isFinite(n) ? n : 0;
  };

  const sumMatch = expr.match(/^(SUM|AVG)\(([A-Z]+\d+):([A-Z]+\d+)\)$/);
  if (sumMatch) {
    const [, fn, startRef, endRef] = sumMatch;
    const s = parseRef(startRef);
    const e = parseRef(endRef);
    if (!s || !e) return '#REF';
    let total = 0;
    let count = 0;
    for (let r = Math.min(s[0], e[0]); r <= Math.max(s[0], e[0]); r++) {
      for (let c = Math.min(s[1], e[1]); c <= Math.max(s[1], e[1]); c++) {
        total += readNum(r, c);
        count++;
      }
    }
    const result = fn === 'AVG' && count > 0 ? total / count : total;
    return Number.isInteger(result) ? String(result) : result.toFixed(2);
  }

  const binMatch = expr.match(/^([A-Z]+\d+)\s*([+\-*/])\s*([A-Z]+\d+)$/);
  if (binMatch) {
    const [, leftRef, op, rightRef] = binMatch;
    const l = parseRef(leftRef);
    const r = parseRef(rightRef);
    if (!l || !r) return '#REF';
    const a = readNum(l[0], l[1]);
    const b = readNum(r[0], r[1]);
    const res = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : b !== 0 ? a / b : 0;
    return Number.isInteger(res) ? String(res) : res.toFixed(2);
  }

  return raw;
}

export function ExcelEditorView({
  doc,
  onBack,
  onSaveSheet,
  onSendToPrint,
  onNotify,
}: ExcelEditorViewProps) {
  const [grid, setGrid] = useState<string[][]>(
    doc.sheetData || [
      ['Item', 'Qty', 'Unit ₹', 'Total ₹'],
      ['A4 Copier Paper (Ream)', '12', '280', '=B2*C2'],
      ['Spiral Binding Coils', '40', '18', '=B3*C3'],
      ['Total', '', '', '=SUM(D2:D3)'],
    ],
  );
  const [activeCell, setActiveCell] = useState<[number, number] | null>([1, 1]);

  const updateCell = (r: number, c: number, val: string) => {
    setGrid((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)));
  };

  const addRow = () => {
    const cols = grid[0]?.length || 4;
    setGrid((prev) => [...prev, Array.from({ length: cols }, () => '')]);
  };

  const handleExportCsv = () => {
    const csv = grid
      .map((row) =>
        row
          .map((cell) => {
            const out = evaluateCell(cell, grid);
            return `"${out.replace(/"/g, '""')}"`;
          })
          .join(','),
      )
      .join('\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${doc.name.replace(/\.xlsx?$/i, '')}.csv`);
    onNotify('Spreadsheet exported as CSV', 'success');
  };

  const activeVal = activeCell ? grid[activeCell[0]]?.[activeCell[1]] ?? '' : '';

  return (
    <div className="min-h-screen w-full bg-light-surface-container-low dark:bg-dark-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 md:px-6 py-2.5 flex flex-col gap-2">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-[15px] md:text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {doc.name}
              </h1>
              <span className="text-[11px] md:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Supports =SUM(), =AVG(), =B2*C2 formulas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSaveSheet(doc.id, grid);
                onNotify('Spreadsheet saved to KB Cloud', 'success');
              }}
              className="min-h-9 px-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              aria-label="Download CSV"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSendToPrint(doc)}
              className="min-h-9 px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Formula Bar */}
        <div className="max-w-5xl w-full mx-auto flex items-center gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary min-w-[44px] text-center">
            {activeCell ? `${colLetter(activeCell[1])}${activeCell[0] + 1}` : '--'}
          </span>
          <input
            type="text"
            value={activeVal}
            disabled={!activeCell}
            onChange={(e) => {
              if (activeCell) updateCell(activeCell[0], activeCell[1], e.target.value);
            }}
            placeholder="Enter value or formula (e.g. =SUM(D2:D4))"
            className="flex-1 min-h-9 px-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant font-mono text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
          <button
            type="button"
            onClick={addRow}
            className="min-h-9 px-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Row</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        <div className="w-full overflow-x-auto rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-low shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-light-surface-container-low dark:bg-dark-surface-container-high text-xs font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="w-10 border-r border-b border-light-outline-variant dark:border-dark-outline-variant p-2 text-center">#</th>
                {(grid[0] || []).map((_, ci) => (
                  <th
                    key={ci}
                    className="min-w-[130px] border-r last:border-r-0 border-b border-light-outline-variant dark:border-dark-outline-variant p-2 text-center font-semibold"
                  >
                    {colLetter(ci)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((row, ri) => (
                <tr key={ri}>
                  <td className="border-r border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container text-center font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant p-2">
                    {ri + 1}
                  </td>
                  {row.map((cell, ci) => {
                    const isActive = activeCell?.[0] === ri && activeCell?.[1] === ci;
                    const display = isActive ? cell : evaluateCell(cell, grid);
                    return (
                      <td
                        key={ci}
                        onClick={() => setActiveCell([ri, ci])}
                        className={`border-r last:border-r-0 border-b border-light-outline-variant dark:border-dark-outline-variant p-0 ${
                          isActive ? 'ring-2 ring-inset ring-light-primary dark:ring-dark-primary' : ''
                        }`}
                      >
                        <input
                          type="text"
                          value={display}
                          onFocus={() => setActiveCell([ri, ci])}
                          onChange={(e) => updateCell(ri, ci, e.target.value)}
                          className={`w-full px-3 py-2.5 bg-transparent text-sm focus:outline-none tabular-nums ${
                            ri === 0 ? 'font-semibold' : ''
                          } ${cell.startsWith('=') && !isActive ? 'font-mono text-light-primary dark:text-dark-primary font-semibold' : 'text-light-on-surface dark:text-dark-on-surface'}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
