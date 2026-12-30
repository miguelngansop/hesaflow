/**
 * Finds where an extracted value is written in a document.
 *
 * Pure functions, without React or pdf.js: the viewer gives the text items of a page
 * (coordinates from 0 to 1, page NOT rotated) and this module returns the zone that
 * holds the value. When the page has no text (photo, scan), callers fall back on the
 * box estimated by the vision model.
 */

import { foldText } from '../../lib/text';
import type { FieldLocation } from '../../types/instance';

/** What the interface asks to highlight. */
export interface HighlightRequest {
  /** Stable key (field name, row index…), used by the animations. */
  key: string;
  /** Value to look for in the text of the PDF. */
  text?: string | null;
  /** Fallback: box estimated by the model. */
  bbox?: FieldLocation | null;
}

/** Rectangle from 0 to 1, relative to the page before rotation, origin at the top left. */
export interface NormRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Text item of a page, coordinates from 0 to 1. */
export interface TextItemBox {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A possible match: merged rectangles, and their centre to compare matches. */
export interface MatchCandidate {
  rects: NormRect[];
  center: { x: number; y: number };
}

interface IndexedChar {
  ch: string;
  /** Index of the source item, or -1 for the virtual separator between two items. */
  item: number;
  /** Position of the character inside its item, from 0 to 1. */
  fracStart: number;
  fracEnd: number;
}

export interface PageIndex {
  items: TextItemBox[];
  chars: IndexedChar[];
  /** Positions, in `chars`, of the letters and digits. */
  compactMap: number[];
  /** The same letters and digits as a string (lower case, no accents). */
  compactText: string;
}

const isAlnum = (ch: string): boolean => /[a-z0-9]/.test(ch);
const isDigit = (ch: string): boolean => ch >= '0' && ch <= '9';

// --- Index of a page ------------------------------------------------------------

export function buildPageIndex(items: TextItemBox[]): PageIndex {
  const chars: IndexedChar[] = [];
  items.forEach((item, itemIdx) => {
    const folded = foldText(item.str);
    const len = folded.length || 1;
    for (let i = 0; i < folded.length; i++) {
      chars.push({ ch: folded[i], item: itemIdx, fracStart: i / len, fracEnd: (i + 1) / len });
    }
    // Two neighbouring items must not read as one word.
    chars.push({ ch: ' ', item: -1, fracStart: 0, fracEnd: 0 });
  });

  const compactMap: number[] = [];
  let compactText = '';
  chars.forEach((c, i) => {
    if (isAlnum(c.ch)) {
      compactMap.push(i);
      compactText += c.ch;
    }
  });

  return { items, chars, compactMap, compactText };
}

// --- Ways to write a value ------------------------------------------------------

/** Units and symbols often found next to an amount or a quantity. */
const UNIT_TOKENS = new Set([
  'cad', 'usd', 'eur', 'chf', 'gbp', 'fcfa', 'xaf', 'xof',
  'unit', 'units', 'unite', 'unites', 'u', 'pcs', 'pc', 'qty',
  'kg', 'g', 'mg', 'l', 'ml', 'cl', 'm', 'cm', 'mm', 'm2', 'm3',
  'h', 'hr', 'hrs', 'ht', 'ttc', 'tva', 'tps', 'tvq', 'gst', 'pst', 'qst', 'tax',
]);

/** A number with nothing around it but known units: `500,00 $`, `20%`, `335.00 Units`. */
const isNumericValue = (folded: string): boolean => {
  if (!/\d/.test(folded)) return false;
  const residue = folded.replace(/[\d\s.,'’\-+$€£¥%]/g, ' ');
  return residue
    .split(/\s+/)
    .filter(Boolean)
    .every(tok => UNIT_TOKENS.has(tok));
};

/**
 * The ways a value may be written in the document, most reliable first. The model
 * normalises dates and amounts, so the text rarely matches as is. `numeric` variants
 * only match a whole number, never a part of a longer one.
 */
export function buildSearchVariants(rawValue: string): Array<{ compact: string; numeric: boolean }> {
  const value = rawValue.trim();
  if (!value) return [];
  const variants: Array<{ compact: string; numeric: boolean }> = [];
  const seen = new Set<string>();
  const push = (compact: string, numeric: boolean) => {
    if (compact.length >= 2 && !seen.has(compact)) {
      seen.add(compact);
      variants.push({ compact, numeric });
    }
  };

  const folded = foldText(value);
  const compactAll = folded.replace(/[^a-z0-9]/g, '');

  // ISO date → the usual orders.
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const [, y, m, d] = iso;
    const dU = String(parseInt(d, 10));
    const mU = String(parseInt(m, 10));
    push(`${y}${m}${d}`, true); // 2012-12-10 / 2012.12.10 …
    push(`${d}${m}${y}`, true); // 10/12/2012
    push(`${m}${d}${y}`, true); // 12/10/2012
    push(`${dU}${mU}${y}`, true); // 1/2/2026
    push(`${mU}${dU}${y}`, true);
    push(`${d}${m}${y.slice(2)}`, true); // 10/12/12
    return variants;
  }

  if (isNumericValue(folded)) {
    const numericPart = folded.replace(/[^\d.,]/g, ' ').trim();
    const digits = numericPart.replace(/\D/g, '');
    if (digits) {
      push(digits, true);
      // `500.00` may be written `500`. Only empty decimals go: `1200.00` gives `1200`.
      const intOnly = numericPart.replace(/[.,]0+(?!\d)/, '').replace(/\D/g, '');
      if (intOnly.length >= 2 && intOnly !== digits) push(intOnly, true);
    }
    return variants;
  }

  // Free text, then shorter and shorter pieces for long or slightly reworded labels.
  push(compactAll, false);
  if (compactAll.length > 24) push(compactAll.slice(0, 24), false);
  if (compactAll.length > 14) push(compactAll.slice(0, 14), false);
  const words = folded.split(/[^a-z0-9]+/).filter(w => w.length >= 5);
  if (words.length) push(words.sort((a, b) => b.length - a.length)[0], false);
  return variants;
}

// --- Search ---------------------------------------------------------------------

const MAX_OCCURRENCES = 50;

const allOccurrences = (haystack: string, needle: string): number[] => {
  const out: number[] = [];
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    out.push(idx);
    if (out.length >= MAX_OCCURRENCES) break;
    idx = haystack.indexOf(needle, idx + 1);
  }
  return out;
};

/** Merges the rectangles that touch on the same line. */
export function mergeRects(rects: NormRect[]): NormRect[] {
  if (rects.length <= 1) return rects;
  const sorted = [...rects].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2) || a.x - b.x);
  const merged: NormRect[] = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    const sameLine = last && Math.abs(last.y + last.h / 2 - (r.y + r.h / 2)) < Math.max(last.h, r.h) * 0.6;
    const closeX = last && r.x - (last.x + last.w) < Math.max(last.h, r.h) * 1.2;
    if (last && sameLine && closeX) {
      const x2 = Math.max(last.x + last.w, r.x + r.w);
      const y1 = Math.min(last.y, r.y);
      const y2 = Math.max(last.y + last.h, r.y + r.h);
      last.x = Math.min(last.x, r.x);
      last.w = x2 - last.x;
      last.y = y1;
      last.h = y2 - y1;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

/** Rectangles that cover a range of `chars`. */
function spanToRects(index: PageIndex, start: number, end: number): NormRect[] {
  const rects: NormRect[] = [];
  let current: { item: number; fracStart: number; fracEnd: number } | null = null;
  for (let i = start; i <= end; i++) {
    const c = index.chars[i];
    if (c.item === -1) continue;
    if (current && current.item === c.item) {
      current.fracEnd = c.fracEnd;
    } else {
      if (current) rects.push(sliceItem(index.items[current.item], current.fracStart, current.fracEnd));
      current = { item: c.item, fracStart: c.fracStart, fracEnd: c.fracEnd };
    }
  }
  if (current) rects.push(sliceItem(index.items[current.item], current.fracStart, current.fracEnd));
  return mergeRects(rects);
}

const sliceItem = (item: TextItemBox, fracStart: number, fracEnd: number): NormRect => ({
  x: item.x + item.w * fracStart,
  y: item.y,
  w: item.w * Math.max(fracEnd - fracStart, 0.01),
  h: item.h,
});

/**
 * Is there a digit next to this position? One separator inside an item is skipped, as in
 * `1 200`, `1,097.75` or `1'000`. The edge of an item, or two separators in a row
 * (columns of a table), ends the number.
 */
const digitNeighbor = (chars: IndexedChar[], from: number, dir: -1 | 1): boolean => {
  let skipped = 0;
  for (let i = from; i >= 0 && i < chars.length; i += dir) {
    const c = chars[i];
    if (c.item === -1) return false;
    if (isAlnum(c.ch)) return isDigit(c.ch);
    if (++skipped > 1) return false;
  }
  return false;
};

/** Every place where a value is written, for the first variant that matches. */
export function findValueInPage(index: PageIndex, rawValue: string): MatchCandidate[] {
  if (!index.compactText) return [];
  for (const variant of buildSearchVariants(rawValue)) {
    const occurrences = allOccurrences(index.compactText, variant.compact);
    const candidates: MatchCandidate[] = [];
    for (const occ of occurrences) {
      const startChar = index.compactMap[occ];
      const endChar = index.compactMap[occ + variant.compact.length - 1];
      if (variant.numeric) {
        // `200` must not match inside `12005` or `1 200`.
        if (digitNeighbor(index.chars, startChar - 1, -1) || digitNeighbor(index.chars, endChar + 1, 1)) continue;
      }
      const rects = spanToRects(index, startChar, endChar);
      if (!rects.length) continue;
      const x = rects.reduce((sum, r) => sum + r.x + r.w / 2, 0) / rects.length;
      const y = rects.reduce((sum, r) => sum + r.y + r.h / 2, 0) / rects.length;
      candidates.push({ rects, center: { x, y } });
    }
    if (candidates.length) return candidates;
  }
  return [];
}

/** The match closest to where the model saw the value, or else the first one. */
export function pickBestCandidate(
  candidates: MatchCandidate[],
  hint: { x: number; y: number } | null
): MatchCandidate | null {
  if (!candidates.length) return null;
  if (!hint) return candidates[0];
  return candidates.reduce((best, c) => {
    const d = (r: MatchCandidate) => Math.hypot(r.center.x - hint.x, r.center.y - hint.y);
    return d(c) < d(best) ? c : best;
  });
}

// --- Rotation -------------------------------------------------------------------

/** Moves a rectangle to the page turned clockwise by `rotation` degrees (0, 90, 180, 270). */
export function rotateNormRect(r: NormRect, rotation: number): NormRect {
  const rot = ((rotation % 360) + 360) % 360;
  switch (rot) {
    case 90:
      return { x: 1 - (r.y + r.h), y: r.x, w: r.h, h: r.w };
    case 180:
      return { x: 1 - (r.x + r.w), y: 1 - (r.y + r.h), w: r.w, h: r.h };
    case 270:
      return { x: r.y, y: 1 - (r.x + r.w), w: r.h, h: r.w };
    default:
      return r;
  }
}

/** Product of two 2×3 matrices, as in `pdfjs.Util.transform`. */
export const matMul = (m1: number[], m2: number[]): number[] => [
  m1[0] * m2[0] + m1[2] * m2[1],
  m1[1] * m2[0] + m1[3] * m2[1],
  m1[0] * m2[2] + m1[2] * m2[3],
  m1[1] * m2[2] + m1[3] * m2[3],
  m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
  m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
];

/** The model answers in thousandths of the page. */
export const locationToRect = (b: FieldLocation): NormRect => ({
  x: b.x / 1000,
  y: b.y / 1000,
  w: b.w / 1000,
  h: b.h / 1000,
});
