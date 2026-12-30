import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CONTACT_EMAIL } from '../../config/site';
import { errorMessage } from '../../lib/errors';
import { sendDemoRequest } from '../../services/demoRequestService';
import Button from '../ui/Button';
import { inputClass, labelClass } from '../ui/styles';
import DarkHeroBand from './DarkHeroBand';
import { reveal, stagger } from './motion';
import PublicFooter from './PublicFooter';
import PublicHeader from './PublicHeader';
import Seo from './Seo';

const TEXT_FIELDS = [
  { name: 'name', type: 'text', autoComplete: 'name', required: true },
  { name: 'company', type: 'text', autoComplete: 'organization', required: true },
  { name: 'email', type: 'email', autoComplete: 'email', required: true },
  { name: 'phone', type: 'tel', autoComplete: 'tel', required: false },
] as const;

const CHOICES = [
  { name: 'volume', required: true },
  { name: 'system', required: true },
  { name: 'channel', required: false },
  { name: 'team', required: false },
] as const;

const EMPTY_FORM = { name: '', company: '', email: '', phone: '', volume: '', system: '', channel: '', team: '', notes: '' };
type FormField = keyof typeof EMPTY_FORM;

const cardClass =
  'rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/25 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50 sm:p-10';

/** Public form that asks for a demo. */
const DemoRequestScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [docTypes, setDocTypes] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'acknowledged' | 'received' | null>(null);

  const options = (name: string) => t(`demoRequest.options.${name}`, { returnObjects: true }) as string[];

  const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));

  const toggleDocType = (name: string) =>
    setDocTypes(previous => (previous.includes(name) ? previous.filter(other => other !== name) : [...previous, name]));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    try {
      const language = i18n.language.startsWith('en') ? 'en' : 'fr';
      const isAcknowledged = await sendDemoRequest({ ...form, doc_types: docTypes, language });
      setOutcome(isAcknowledged ? 'acknowledged' : 'received');
    } catch (reason) {
      setError(errorMessage(reason, t('demoRequest.failed')));
    } finally {
      setIsSending(false);
    }
  };

  /** Message with the answers already typed, so that they are not lost. */
  const mailLink = () => {
    const lines = Object.keys(form).map(name => `${t(`demoRequest.fields.${name}`)}: ${form[name as FormField] || '-'}`);
    lines.push(`${t('demoRequest.fields.doc_types')}: ${docTypes.join(', ') || '-'}`);
    const subject = encodeURIComponent(t('demoRequest.mailSubject'));
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  const label = (name: string, required: boolean) => (
    <span className={labelClass}>
      {t(`demoRequest.fields.${name}`)}
      {required && <span className="font-normal text-slate-400"> ({t('demoRequest.required')})</span>}
    </span>
  );

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <DarkHeroBand heightClass="h-[40rem]" />
      <Seo
        title={t('demoRequest.title')}
        description={t('demoRequest.subtitle')}
        path="/demo"
        lang={i18n.language}
      />
      <PublicHeader />

      <main className="relative mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <motion.div variants={stagger} initial="hidden" animate="show" className="mb-10 text-center">
          <motion.h1 variants={reveal} className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t('demoRequest.title')}
          </motion.h1>
          <motion.p variants={reveal} className="mx-auto max-w-xl text-lg text-slate-300">
            {t('demoRequest.intro')}
          </motion.p>
        </motion.div>

        {outcome ? (
          <div role="status" className={`${cardClass} text-center`}>
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
              <Check className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="mb-3 text-xl font-semibold text-slate-900 dark:text-white">{t('demoRequest.sent.title')}</h2>
            <p className="mx-auto max-w-md text-slate-600 dark:text-slate-400">{t(`demoRequest.sent.${outcome}`)}</p>
          </div>
        ) : (
          <form onSubmit={submit} className={`${cardClass} space-y-6`}>
            <div className="grid gap-5 sm:grid-cols-2">
              {TEXT_FIELDS.map(({ name, required, ...input }) => (
                <label key={name} className="block">
                  {label(name, required)}
                  <input
                    {...input}
                    name={name}
                    required={required}
                    value={form[name]}
                    onChange={onChange}
                    placeholder={t(`demoRequest.placeholders.${name}`)}
                    className={inputClass}
                  />
                </label>
              ))}
              {CHOICES.map(({ name, required }) => (
                <label key={name} className="block">
                  {label(name, required)}
                  <select name={name} required={required} value={form[name]} onChange={onChange} className={inputClass}>
                    <option value="">{t('demoRequest.select')}</option>
                    {options(name).map(option => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <fieldset>
              <legend className={labelClass}>{t('demoRequest.fields.doc_types')}</legend>
              <div className="flex flex-wrap gap-2">
                {options('doc_types').map(name => {
                  const isSelected = docTypes.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleDocType(name)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                      {name}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label className="block">
              {label('notes', false)}
              <textarea
                name="notes"
                rows={4}
                maxLength={4000}
                value={form.notes}
                onChange={onChange}
                placeholder={t('demoRequest.placeholders.notes')}
                className={inputClass}
              />
            </label>

            {error && (
              <div role="alert" className="text-sm text-red-600 dark:text-red-400">
                <p>{error}</p>
                {CONTACT_EMAIL && (
                  <p className="mt-1">
                    {t('demoRequest.writeUs')}{' '}
                    <a href={mailLink()} className="font-medium underline">
                      {CONTACT_EMAIL}
                    </a>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" variant="accent" icon={Send} busy={isSending}>
                {t(isSending ? 'demoRequest.submitting' : 'demoRequest.submit')}
              </Button>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('demoRequest.privacy')}</p>
            </div>
          </form>
        )}
      </main>

      <div className="relative">
        <PublicFooter />
      </div>
    </div>
  );
};

export default DemoRequestScreen;
