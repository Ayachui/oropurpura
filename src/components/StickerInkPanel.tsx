import { useId } from 'react';
import type { Lang } from '../types/inventory';
import {
  getStickerPrintGuide,
  type CmykInkReport,
  type StickerPrintTheme,
} from '../utils/labelInkPalette';

interface StickerCrestSvgProps {
  color: string;
  className?: string;
}

export function StickerCrestSvg({ color, className }: StickerCrestSvgProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      shapeRendering="geometricPrecision"
    >
      <defs>
        <mask id={`${uid}-n`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect width="200" height="200" fill="white" />
          <path
            d="M 95.5 44 C 71 62, 62 83, 62 104 C 62 125, 71 146, 95.5 164"
            stroke="black"
            strokeWidth="4.4"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M 85 72 C 91 74, 92.5 84, 85 89 C 77.5 84, 79 74, 85 72 Z" fill="black" />
          <path
            d="M 84.5 94.5 C 91.5 97, 93 108, 84.5 113.5 C 76 108, 77.5 97, 84.5 94.5 Z"
            fill="black"
          />
          <path d="M 85 119 C 91 121, 92.5 131, 85 136 C 77.5 131, 79 121, 85 119 Z" fill="black" />
          <path
            d="M 52 93 C 35 83, 24 70, 17 55"
            stroke="black"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 55 138 C 36 138, 22 132, 13 121"
            stroke="black"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
        <mask id={`${uid}-r`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect width="200" height="200" fill="white" />
          <polygon points="100,2 109,21 127,26 109,31 100,46 91,31 73,26 91,21" fill="black" />
          <polygon points="100,168 113,183 100,198 87,183" fill="black" />
          <path d="M 58 98 C 30 92, 13 72, 10 44 C 37 49, 55 68, 60 94 Z" fill="black" />
          <path d="M 62 144 C 33 151, 13 141, 4 114 C 30 113, 49 122, 62 138 Z" fill="black" />
          <circle cx="173" cy="60" r="13" fill="black" />
          <circle cx="181" cy="104" r="13.5" fill="black" />
          <circle cx="173" cy="148" r="13" fill="black" />
          <line x1="145" y1="74" x2="173" y2="60" stroke="black" strokeWidth="11" />
          <line x1="152" y1="104" x2="181" y2="104" stroke="black" strokeWidth="11" />
          <line x1="145" y1="134" x2="173" y2="148" stroke="black" strokeWidth="11" />
        </mask>
      </defs>

      <circle
        cx="100"
        cy="104"
        r="76"
        stroke={color}
        strokeWidth="3.6"
        fill="none"
        mask={`url(#${uid}-r)`}
      />
      <g fill={color}>
        <polygon points="100,7 104.8,21 118,25.5 104.8,30 100,42 95.2,30 82,25.5 95.2,21" />
        <polygon points="100,172.5 109,183.5 100,194.5 91,183.5" />
      </g>
      <g fill={color} mask={`url(#${uid}-n)`}>
        <path d="M 97 35 C 64 50, 46 76, 46 104 C 46 132, 64 158, 97 173 L 97 35 Z" />
        <path d="M 54 96 C 29 88, 15 69, 13 46 C 36 51, 51 69, 57 93 Z" />
        <path d="M 58 141 C 32 146, 15 137, 8 116 C 30 115, 47 123, 59 136 Z" />
      </g>
      <g stroke={color} strokeLinecap="round" strokeLinejoin="miter" fill="none">
        <polygon points="103,35 135,56 153,86 153,122 135,152 103,173" strokeWidth="5.2" />
        <polyline points="103,35 129,76 103,104 129,132 103,173" strokeWidth="3.8" />
        <line x1="129" y1="76" x2="153" y2="86" strokeWidth="3.6" />
        <line x1="103" y1="104" x2="153" y2="104" strokeWidth="3.8" />
        <line x1="129" y1="132" x2="153" y2="122" strokeWidth="3.6" />
        <polygon points="103,35 129,76 103,104" fill={color} stroke="none" />
        <polygon points="129,132 153,122 153,104 103,104" fill={color} stroke="none" />
        <polyline points="143,70 156,60 166,60" strokeWidth="4.2" />
        <line x1="153" y1="104" x2="174" y2="104" strokeWidth="4.4" />
        <polyline points="143,138 156,148 166,148" strokeWidth="4.2" />
      </g>
      <g>
        <circle cx="173" cy="60" r="7.2" stroke={color} strokeWidth="3.8" fill="none" />
        <circle cx="181" cy="104" r="7.6" fill={color} />
        <circle cx="173" cy="148" r="7.2" stroke={color} strokeWidth="3.8" fill="none" />
      </g>
    </svg>
  );
}

interface StickerInkPanelProps {
  lang: Lang;
  theme: StickerPrintTheme;
  inkReport: CmykInkReport | null;
}

export function StickerInkPanel({ lang, theme, inkReport }: StickerInkPanelProps) {
  const guide = getStickerPrintGuide(lang, theme);
  const isEn = lang === 'en';
  const isThermal = theme === 'thermal';

  const channels = [
    { key: 'c', label: 'C', title: isEn ? 'Cyan' : 'Cian', val: inkReport?.channels.c ?? 0, color: '#0891B2' },
    { key: 'm', label: 'M', title: 'Magenta', val: inkReport?.channels.m ?? 0, color: '#BE185D' },
    { key: 'y', label: 'Y', title: isEn ? 'Yellow' : 'Amarillo', val: inkReport?.channels.y ?? 0, color: '#CA8A04' },
    { key: 'k', label: 'K', title: isEn ? 'Black' : 'Negro', val: inkReport?.channels.k ?? 0, color: '#27272A' },
  ];

  const tacLabel = inkReport
    ? isThermal
      ? `${inkReport.tacPct.toFixed(1)}% K`
      : `${inkReport.tacPct.toFixed(1)}% TAC`
    : isEn
      ? 'Measuring...'
      : 'Midiendo...';

  const statusPill = isThermal
    ? isEn
      ? 'Direct Thermal B/W'
      : 'Térmica B/N'
    : inkReport?.isBalanced
      ? isEn
        ? 'Balanced CMYK'
        : 'CMYK equilibrado'
      : isEn
        ? 'Eco Inkjet'
        : 'Eco Inyección';

  return (
    <div className="sticker-ink-panel no-print">
      <div className="sticker-ink-top">
        <div className="sticker-ink-metric">
          <span className="sticker-ink-k mono">
            {isEn ? 'INK COVERAGE (10×10 CM)' : 'COBERTURA TINTA (10×10 CM)'}
          </span>
          <div className="sticker-ink-badges mono">
            <strong className="sticker-ink-tac">{tacLabel}</strong>
            <span className={`sticker-ink-pill ${inkReport?.isBalanced && !isThermal ? 'is-balanced' : ''}`}>
              {statusPill}
            </span>
          </div>
        </div>

        <div className="sticker-cmyk-bars" aria-label="Balance CMYK">
          {channels.map((ch) => (
            <div key={ch.key} className="sticker-cmyk-item" title={`${ch.title}: ${ch.val}%`}>
              <div className="sticker-cmyk-head mono">
                <span style={{ color: ch.color }}>{ch.label}</span>
                <span>{inkReport ? `${ch.val}%` : '--'}</span>
              </div>
              <div className="sticker-cmyk-track">
                <div
                  className="sticker-cmyk-fill"
                  style={{
                    width: `${Math.min(100, Math.max(0, ch.val))}%`,
                    backgroundColor: ch.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <details className="sticker-ink-guide" open>
        <summary className="sticker-ink-guide-summary mono">
          <span>{guide.title}</span>
          <span className="sticker-ink-format">{guide.formatLine}</span>
        </summary>
        <ul className="sticker-ink-tips">
          {guide.printerTips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
