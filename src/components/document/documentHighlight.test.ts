import { describe, expect, it } from 'vitest';
import {
  buildPageIndex,
  buildSearchVariants,
  findValueInPage,
  locationToRect,
  mergeRects,
  pickBestCandidate,
  rotateNormRect,
  type TextItemBox,
} from './documentHighlight';

/** Lines of text, one item each, 10 % of the page wide. */
const page = (...texts: string[]) =>
  buildPageIndex(texts.map((str, i): TextItemBox => ({ str, x: 0.1, y: i * 0.1, w: 0.1, h: 0.02 })));

describe('findValueInPage', () => {
  it('ignores case, accents and punctuation', () => {
    expect(findValueInPage(page('N° FACTURE : F-20418'), 'f 20418')).toHaveLength(1);
    expect(findValueInPage(page('Papeterie du Fleuve'), 'PAPETERIE DU FLEUVE')).toHaveLength(1);
    expect(findValueInPage(page('Numéro de référence'), 'numero de reference')).toHaveLength(1);
  });

  it('finds an ISO date written another way', () => {
    expect(findValueInPage(page('Date : 05/03/2026'), '2026-03-05')).toHaveLength(1);
    expect(findValueInPage(page('Date : 3/5/2026'), '2026-03-05')).toHaveLength(1);
  });

  it('finds an amount whatever its separators', () => {
    expect(findValueInPage(page('1 250,00 $'), '1250.00')).toHaveLength(1);
    expect(findValueInPage(page('500'), '500.00')).toHaveLength(1);
  });

  it('never matches a number inside a longer one', () => {
    expect(findValueInPage(page('12005'), '200')).toHaveLength(0);
    expect(findValueInPage(page('1 200'), '200')).toHaveLength(0);
    expect(findValueInPage(page('200', '1 200'), '200')).toHaveLength(1);
  });

  it('covers only the matching part of a text item', () => {
    const [match] = findValueInPage(page('Total 99.50'), '99.50');
    expect(match.rects[0].x).toBeCloseTo(0.1 + 0.1 * (6 / 11));
    expect(match.rects[0].w).toBeCloseTo(0.1 * (5 / 11));
  });

  it('finds nothing in a page without text, or for an empty value', () => {
    expect(findValueInPage(page(), 'Total')).toEqual([]);
    expect(findValueInPage(page('Total'), '  ')).toEqual([]);
  });
});

describe('buildSearchVariants', () => {
  it('starts with the whole text, then tries shorter pieces', () => {
    const [first, ...others] = buildSearchVariants('Surcharge carburant du mois de mars');
    expect(first).toEqual({ compact: 'surchargecarburantdumoisdemars', numeric: false });
    expect(others.every(({ compact }) => compact.length < first.compact.length)).toBe(true);
  });
});

describe('pickBestCandidate', () => {
  const matches = findValueInPage(page('45.00', 'autre', '45.00'), '45.00');

  it('takes the first match without a hint', () => {
    expect(pickBestCandidate(matches, null)).toBe(matches[0]);
    expect(pickBestCandidate([], null)).toBeNull();
  });

  it('takes the match closest to where the model saw the value', () => {
    expect(pickBestCandidate(matches, { x: 0.1, y: 0.22 })).toBe(matches[1]);
  });
});

describe('rectangles', () => {
  it('merges neighbours of the same line only', () => {
    const word = { x: 0.1, y: 0.1, w: 0.1, h: 0.02 };
    const next = { ...word, x: 0.21 };
    const below = { ...word, y: 0.3 };
    const merged = mergeRects([below, next, word]);
    expect(merged).toHaveLength(2);
    expect(merged[0].w).toBeCloseTo(0.21);
  });

  it('comes back to the same place after four quarter turns', () => {
    const start = { x: 0.1, y: 0.2, w: 0.3, h: 0.05 };
    const end = [1, 2, 3, 4].reduce(rect => rotateNormRect(rect, 90), start);
    (['x', 'y', 'w', 'h'] as const).forEach(side => expect(end[side]).toBeCloseTo(start[side]));
  });

  it('converts the thousandths given by the model', () => {
    expect(locationToRect({ page: 1, x: 100, y: 250, w: 500, h: 20 })).toEqual({ x: 0.1, y: 0.25, w: 0.5, h: 0.02 });
  });
});
