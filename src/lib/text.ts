/** Lower case without accents, to compare what users type with what is stored. */
export const foldText = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase();

/** True when one of the texts contains the search. An empty search matches everything. */
export const matchesSearch = (search: string, ...texts: Array<string | null | undefined>): boolean => {
  const needle = foldText(search.trim());
  return !needle || texts.some(text => text && foldText(text).includes(needle));
};

/** `3 champs`, `1 champ`. In French, zero is singular. */
export const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count > 1 ? pluralForm : singular}`;

export const formatFileSize = (bytes: number): string =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / 1024 / 1024).toLocaleString('fr-CA', { maximumFractionDigits: 1 })} Mo`;
