import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import fr from './locales/fr.json';

/** `landing.hero.title`, `demoRequest.options.volume.0`… */
const keysOf = (node: unknown, prefix = ''): string[] =>
  typeof node === 'object' && node !== null
    ? Object.entries(node).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

const textsOf = (node: unknown): string[] =>
  typeof node === 'object' && node !== null ? Object.values(node).flatMap(textsOf) : [String(node)];

describe('translations', () => {
  it('have the same keys in French and in English', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(fr).sort());
  });

  it('are never empty', () => {
    expect([...textsOf(fr), ...textsOf(en)].filter(text => !text.trim())).toEqual([]);
  });
});
