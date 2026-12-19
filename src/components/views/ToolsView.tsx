import { useMemo, useState } from 'react';
import {
  Search,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileType,
  Contrast,
  Minimize2,
  FilePenLine,
  Crop,
  Wand2,
  Images,
  Image as ImageIcon,
  ArrowLeftRight,
  ScanLine,
  ScanText,
  Mic,
  Bot,
  Headphones,
  ChevronRight,
} from 'lucide-react';
import type { Language, ToolId } from '../../types';
import { I18N } from '../../data/i18n';

interface ToolsViewProps {
  lang: Language;
  onOpenTool: (toolId: ToolId) => void;
}

type ToolCategory = 'all' | 'office' | 'pdf' | 'image' | 'convert' | 'scanner' | 'ai';

interface ToolDef {
  id: ToolId;
  category: Exclude<ToolCategory, 'all'>;
  title: string;
  desc: string;
  keywords: string;
  icon: typeof FileText;
  iconTone: string;
  boxedIcon?: boolean;
}

const TOOL_CATALOG: ToolDef[] = [
  // Office Suite
  {
    id: 'word-editor',
    category: 'office',
    title: 'Word Reader & Complete Editor',
    desc: 'DOC / DOCX · Format, tables, Kannada Unicode, export & print',
    keywords: 'word reader complete editor docx doc kannada',
    icon: FileText,
    iconTone: 'text-light-primary dark:text-dark-primary',
    boxedIcon: true,
  },
  {
    id: 'excel-editor',
    category: 'office',
    title: 'Excel Reader & Complete Editor',
    desc: 'XLS / XLSX · Cells, formulas, multi-sheet & CSV export',
    keywords: 'excel reader complete editor xlsx spreadsheet formulas',
    icon: FileSpreadsheet,
    iconTone: 'text-light-secondary dark:text-dark-secondary',
    boxedIcon: true,
  },
  {
    id: 'ppt-editor',
    category: 'office',
    title: 'PPT Reader & Complete Editor',
    desc: 'PPT / PPTX · Edit slides, present & export to PDF',
    keywords: 'ppt powerpoint reader complete editor pptx slides',
    icon: Presentation,
    iconTone: 'text-light-tertiary dark:text-dark-tertiary',
    boxedIcon: true,
  },
  {
    id: 'pdf-editor',
    category: 'office',
    title: 'PDF Reader & Complete Editor',
    desc: 'Zoom, search, annotate, merge, split & print',
    keywords: 'pdf reader complete editor annotate zoom',
    icon: FileType,
    iconTone: 'text-light-error dark:text-dark-error',
    boxedIcon: true,
  },
  // PDF Tools
  {
    id: 'pdf-inverter',
    category: 'pdf',
    title: 'PDF Inverter',
    desc: 'Convert dark-background slides for ink-saving print',
    keywords: 'pdf inverter dark notes invert ink save',
    icon: Contrast,
    iconTone: 'text-light-error dark:text-dark-error',
  },
  {
    id: 'pdf-compressor',
    category: 'pdf',
    title: 'PDF Compressor',
    desc: 'Shrink PDF file size while keeping text sharp',
    keywords: 'pdf compressor reduce size shrink',
    icon: Minimize2,
    iconTone: 'text-light-error dark:text-dark-error',
  },
  {
    id: 'pdf-editor',
    category: 'pdf',
    title: 'PDF Editor',
    desc: 'Annotate, rotate, reorder, merge & split pages',
    keywords: 'pdf editor merge split rotate annotate',
    icon: FilePenLine,
    iconTone: 'text-light-error dark:text-dark-error',
  },
  // Image Tools
  {
    id: 'image-compressor',
    category: 'image',
    title: 'Image Compressor',
    desc: 'Reduce JPG, PNG & WebP size for fast upload',
    keywords: 'image compressor photo jpg png webp',
    icon: Minimize2,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'perspective-crop',
    category: 'image',
    title: 'Perspective Crop',
    desc: 'Straighten skewed document photos & IDs',
    keywords: 'perspective crop passport document straighten',
    icon: Crop,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'image-text-enhancer',
    category: 'image',
    title: 'Image & Text Enhancer',
    desc: 'Sharpen faded ink, remove shadows & boost contrast',
    keywords: 'image text enhancer clarity sharpen contrast',
    icon: Wand2,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'image-to-pdf',
    category: 'image',
    title: 'Image to PDF Converter',
    desc: 'Combine photos into one A4 PDF sheet',
    keywords: 'image to pdf converter jpg png a4 combine',
    icon: Images,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'pdf-to-image',
    category: 'image',
    title: 'PDF to Image Converter',
    desc: 'Export PDF pages as high-res JPG or PNG',
    keywords: 'pdf to image converter jpg png export',
    icon: ImageIcon,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  // Document Conversion
  {
    id: 'word-to-pdf',
    category: 'convert',
    title: 'Word to PDF',
    desc: 'DOCX to print-ready PDF',
    keywords: 'word to pdf convert docx',
    icon: ArrowLeftRight,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'pdf-to-word',
    category: 'convert',
    title: 'PDF to Word',
    desc: 'Editable DOCX output',
    keywords: 'pdf to word convert docx',
    icon: FileText,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  // Scanner
  {
    id: 'live-scanner',
    category: 'scanner',
    title: 'Live Document Scanner',
    desc: 'Auto-edge detection with device camera',
    keywords: 'live document scanner camera',
    icon: ScanLine,
    iconTone: 'text-light-secondary dark:text-dark-secondary',
  },
  {
    id: 'ocr',
    category: 'scanner',
    title: 'Image Text Copy & OCR',
    desc: 'Extract English & Kannada text from photos',
    keywords: 'image text copy ocr extract kannada english',
    icon: ScanText,
    iconTone: 'text-light-secondary dark:text-dark-secondary',
  },
  // AI Tools
  {
    id: 'kannada-voice',
    category: 'ai',
    title: 'Kannada Voice Typing',
    desc: 'Speak in ಕನ್ನಡ to type & export to Word or PDF',
    keywords: 'kannada voice typing mic speech',
    icon: Mic,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'ai-tech',
    category: 'ai',
    title: 'AI Technical Assistant',
    desc: 'Formatting, layout & print setup guidance',
    keywords: 'ai technical assistant help formatting print',
    icon: Bot,
    iconTone: 'text-light-primary dark:text-dark-primary',
  },
  {
    id: 'ai-support',
    category: 'ai',
    title: 'AI Customer Support',
    desc: 'Instant help with UPI, pricing & branch pickup',
    keywords: 'ai customer support orders upi pricing',
    icon: Headphones,
    iconTone: 'text-light-secondary dark:text-dark-secondary',
  },
];

const SECTIONS: Array<{
  category: Exclude<ToolCategory, 'all'>;
  title: string;
  aside?: string;
  asideTone?: string;
  gridCols?: string;
}> = [
  { category: 'office', title: 'Office Suite', aside: 'Built-in Editors', asideTone: 'text-light-primary dark:text-dark-primary' },
  { category: 'pdf', title: 'PDF Tools' },
  { category: 'image', title: 'Image Tools' },
  { category: 'convert', title: 'Document Conversion', gridCols: 'grid-cols-2' },
  { category: 'scanner', title: 'Scanner', aside: 'Camera Native', asideTone: 'text-light-secondary dark:text-dark-secondary' },
  { category: 'ai', title: 'AI Tools', aside: 'Mic & Chat', asideTone: 'text-light-secondary dark:text-dark-secondary' },
];

const FILTER_CHIPS: Array<{ id: ToolCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'office', label: 'Office Suite' },
  { id: 'pdf', label: 'PDF' },
  { id: 'image', label: 'Image' },
  { id: 'convert', label: 'Convert' },
  { id: 'scanner', label: 'Scanner' },
  { id: 'ai', label: 'AI Tools' },
];

export function ToolsView({ lang, onOpenTool }: ToolsViewProps) {
  const t = I18N[lang];
  const [activeFilter, setActiveFilter] = useState<ToolCategory>('all');
  const [query, setQuery] = useState('');

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<Exclude<ToolCategory, 'all'>, ToolDef[]>();
    for (const sec of SECTIONS) {
      if (activeFilter !== 'all' && activeFilter !== sec.category) continue;
      const items = TOOL_CATALOG.filter((item) => {
        if (item.category !== sec.category) return false;
        if (!q) return true;
        return `${item.title} ${item.desc} ${item.keywords}`.toLowerCase().includes(q);
      });
      if (items.length > 0) map.set(sec.category, items);
    }
    return map;
  }, [activeFilter, query]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Search */}
      <section className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-[26px] md:text-[32px] leading-tight tracking-[-0.4px] font-bold text-light-on-surface dark:text-dark-on-surface">
              {t.toolsTitle}
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.toolsSub}
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-semibold shrink-0"
          >
            {t.freeTag}
          </span>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchToolsPlaceholder}
            aria-label="Search tools"
            className="w-full min-h-11 pl-10 pr-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter tool categories">
          {FILTER_CHIPS.map((chip) => {
            const selected = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveFilter(chip.id)}
                className={`min-h-9 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {filteredByCategory.size === 0 ? (
        <div className="rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-10 text-center flex flex-col items-center gap-2">
          <p className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            No matching tools found
          </p>
          <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try searching for &ldquo;PDF&rdquo;, &ldquo;OCR&rdquo;, &ldquo;Kannada&rdquo;, or &ldquo;Word&rdquo;.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {SECTIONS.map((sec) => {
            const items = filteredByCategory.get(sec.category);
            if (!items) return null;

            const isConvert = sec.category === 'convert';
            return (
              <section key={sec.category} aria-label={sec.title} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                    {sec.title}
                  </h2>
                  {sec.aside && (
                    <span className={`text-xs font-semibold ${sec.asideTone || ''}`}>{sec.aside}</span>
                  )}
                </div>

                <div className={`grid gap-2.5 ${isConvert ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2'}`}>
                  {items.map((tool) => {
                    const Icon = tool.icon;
                    if (isConvert) {
                      return (
                        <button
                          key={`${sec.category}-${tool.id}-${tool.title}`}
                          type="button"
                          onClick={() => onOpenTool(tool.id)}
                          className="h-full text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-2 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Icon className={`w-5 h-5 shrink-0 ${tool.iconTone}`} aria-hidden="true" />
                            <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {tool.title}
                            </h3>
                          </div>
                          <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {tool.desc}
                          </p>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={`${sec.category}-${tool.id}-${tool.title}`}
                        type="button"
                        onClick={() => onOpenTool(tool.id)}
                        className="text-left rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {tool.boxedIcon ? (
                            <div className="w-10 h-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center shrink-0">
                              <Icon className={`w-5 h-5 ${tool.iconTone}`} aria-hidden="true" />
                            </div>
                          ) : (
                            <Icon className={`w-5 h-5 shrink-0 ${tool.iconTone}`} aria-hidden="true" />
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {tool.title}
                            </span>
                            <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                              {tool.desc}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
