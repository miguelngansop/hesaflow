import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

const lines = (rows: string[][]) => toCsv(['Nom', 'Total'], rows).replace('\uFEFF', '').split('\r\n').slice(1);

describe('toCsv', () => {
  it('starts with the mark Excel needs to read accents', () => {
    expect(toCsv(['Échéance'], [])).toBe('\uFEFFÉchéance');
  });

  it('quotes the cells that contain a separator, a quote or a line break', () => {
    expect(lines([['Cap; Rouge', 'dit "le Cap"']])).toEqual(['"Cap; Rouge";"dit ""le Cap"""']);
  });

  it('keeps a value that looks like a formula as text, but not a negative amount', () => {
    expect(lines([['=HYPERLINK("x")', '-45,00']])).toEqual([`"'=HYPERLINK(""x"")";-45,00`]);
  });
});
