/** Text of the public pages that lives next to its data rather than in the locale files. */
export interface Localized<T = string> {
  fr: T;
  en: T;
}

/** Value in the displayed language (`en`, `en-CA`…), French by default. */
export const pick = <T>(field: Localized<T>, language: string): T =>
  language.startsWith('en') ? field.en : field.fr;
