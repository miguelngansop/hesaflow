import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/** Keeps `<html lang>` in step with the language of the interface. */
export function useLanguageEffect(): void {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = i18n.language.split('-')[0];
  }, [i18n.language]);
}
