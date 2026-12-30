import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  buildPageIndex,
  findValueInPage,
  locationToRect,
  matMul,
  pickBestCandidate,
  rotateNormRect,
  type HighlightRequest,
  type NormRect,
  type PageIndex,
  type TextItemBox,
} from './documentHighlight';

export interface ActiveHighlight {
  page: number;
  rects: NormRect[];
  /**
   * Where the rectangles come from, because the two do not share the same axes:
   * `text` ones follow the page as stored in the PDF, `model` ones follow the page
   * once upright (the model reads an image where the PDF's own rotation is applied).
   */
  source: 'text' | 'model';
}

interface Options {
  /** `null` while the document loads, and for an image. */
  pdf: PDFDocumentProxy | null;
  page: number;
  highlight: HighlightRequest | null;
  /** Called when the value is on another page. */
  onPageChange: (page: number) => void;
}

async function readPageIndex(pdf: PDFDocumentProxy, pageNumber: number): Promise<PageIndex> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1, rotation: 0 });
  const { items } = await page.getTextContent();
  const boxes: TextItemBox[] = [];
  for (const item of items) {
    if (!('str' in item) || !item.str.trim()) continue;
    const transform = matMul(viewport.transform, item.transform);
    const height = Math.hypot(transform[2], transform[3]) || 1;
    boxes.push({
      str: item.str,
      x: transform[4] / viewport.width,
      y: (transform[5] - height) / viewport.height,
      w: item.width / viewport.width,
      h: height / viewport.height,
    });
  }
  return buildPageIndex(boxes);
}

/** Rotation stored in the PDF for this page (0, 90, 180 or 270). */
async function readRotation(pdf: PDFDocumentProxy, pageNumber: number): Promise<number> {
  const page = await pdf.getPage(pageNumber);
  return ((page.rotate % 360) + 360) % 360;
}

/** Order in which pages are searched: where the model saw the value, this page, the others. */
function searchOrder(pageCount: number, hintPage: number | undefined, currentPage: number): number[] {
  const all = Array.from({ length: pageCount }, (_, i) => i + 1);
  return [...new Set([hintPage, currentPage, ...all])].filter(
    (p): p is number => p !== undefined && p >= 1 && p <= pageCount,
  );
}

/** Finds the rectangles to highlight for a value, and the rotation of the current page. */
export function useDocumentHighlight({ pdf, page, highlight, onPageChange }: Options) {
  const indexes = useRef(new Map<number, Promise<PageIndex>>());
  const [active, setActive] = useState<ActiveHighlight | null>(null);
  const [rotation, setRotation] = useState<{ pdf: PDFDocumentProxy; page: number; value: number } | null>(null);

  // The current page and the callback are read when a search ends, but must not restart it.
  const latest = useRef({ page, onPageChange });
  useEffect(() => {
    latest.current = { page, onPageChange };
  });

  useEffect(() => {
    indexes.current = new Map();
  }, [pdf]);

  useEffect(() => {
    if (!pdf) return;
    let stale = false;
    readRotation(pdf, page)
      .catch(() => 0)
      .then(value => {
        if (!stale) setRotation({ pdf, page, value });
      });
    return () => {
      stale = true;
    };
  }, [pdf, page]);

  useEffect(() => {
    // Moving fast over the list starts many searches: only the last one may answer.
    let stale = false;

    const findText = async (document: PDFDocumentProxy, request: HighlightRequest) => {
      const { text, bbox } = request;
      if (!text) return null;
      for (const number of searchOrder(document.numPages, bbox?.page, latest.current.page)) {
        if (!indexes.current.has(number)) indexes.current.set(number, readPageIndex(document, number));
        const index = await indexes.current.get(number)!;
        if (stale) return null;
        let hint = null;
        if (bbox?.page === number) {
          // Back to the axes of the stored page, to compare distances with the text.
          const rect = rotateNormRect(locationToRect(bbox), 360 - (await readRotation(document, number)));
          hint = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
        }
        const match = pickBestCandidate(findValueInPage(index, text), hint);
        if (match) return { page: number, rects: match.rects, source: 'text' as const };
      }
      return null;
    };

    const resolve = async (): Promise<ActiveHighlight | null> => {
      if (!highlight) return null;
      const found = pdf && (await findText(pdf, highlight).catch(() => null));
      if (found) return found;
      const { bbox } = highlight;
      return bbox ? { page: Math.max(1, bbox.page), rects: [locationToRect(bbox)], source: 'model' } : null;
    };

    resolve().then(result => {
      if (stale) return;
      setActive(result);
      if (result && pdf && result.page !== latest.current.page) latest.current.onPageChange(result.page);
    });
    return () => {
      stale = true;
    };
  }, [highlight, pdf]);

  const scrollIntoView = useCallback((element: HTMLElement | null) => {
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, []);

  return {
    active,
    /** `null` until known, so the page is not drawn on its side for an instant. */
    pageRotation: rotation?.pdf === pdf && rotation?.page === page ? rotation.value : null,
    scrollIntoView,
  };
}
