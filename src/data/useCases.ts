import type { Localized } from './localized';

/** What the product does for a line of business. No customer name, no figure. */
export interface UseCase {
  slug: string;
  image: string;
  sector: Localized;
  documents: Localized<string[]>;
  description: Localized;
  outcomes: Localized<string[]>;
}

export const useCases: UseCase[] = [
  {
    slug: 'comptabilite',
    image: '/images/use-cases/comptabilite.webp',
    sector: { fr: 'Cabinets comptables', en: 'Accounting firms' },
    documents: {
      fr: ['Factures fournisseurs', 'Notes de frais', 'Reçus'],
      en: ['Supplier invoices', 'Expense reports', 'Receipts'],
    },
    description: {
      fr: 'Déposez les factures de vos clients par lot. Hesaflow en extrait les données, signale les cas à vérifier et prépare l’export pour votre outil comptable.',
      en: 'Drop your clients’ invoices in batches. Hesaflow extracts the data, flags cases to review, and prepares the export for your accounting tool.',
    },
    outcomes: {
      fr: [
        'Fini la ressaisie facture par facture',
        'La validation se concentre sur les cas ambigus',
        'Export CSV, API ou webhook vers votre logiciel',
      ],
      en: [
        'No more re-keying invoice by invoice',
        'Validation focuses on ambiguous cases',
        'CSV export, API or webhook to your software',
      ],
    },
  },
  {
    slug: 'transport-logistique',
    image: '/images/use-cases/transport-logistique.webp',
    sector: { fr: 'Transport & logistique', en: 'Transport & logistics' },
    documents: {
      fr: ['Bons de livraison', 'Connaissements', 'Bons de commande'],
      en: ['Delivery notes', 'Bills of lading', 'Purchase orders'],
    },
    description: {
      fr: 'Déposez vos bons de livraison par lot. Hesaflow lit références et quantités et structure les données, prêtes à intégrer votre système de gestion.',
      en: 'Drop your delivery notes in batches. Hesaflow reads references and quantities and structures the data, ready to feed your management system.',
    },
    outcomes: {
      fr: [
        'Traitement par lot des gros volumes',
        'Références et quantités extraites automatiquement',
        'Données prêtes pour le rapprochement des commandes',
      ],
      en: [
        'Batch processing for high volumes',
        'References and quantities extracted automatically',
        'Data ready for order matching',
      ],
    },
  },
  {
    slug: 'distribution',
    image: '/images/use-cases/distribution.webp',
    sector: { fr: 'Distribution & commerce de gros', en: 'Distribution & wholesale' },
    documents: {
      fr: ['Factures', 'Bons de commande', 'Bordereaux'],
      en: ['Invoices', 'Purchase orders', 'Packing slips'],
    },
    description: {
      fr: 'Hesaflow transforme vos documents fournisseurs en données structurées, quelle que soit leur mise en page, sans saisie manuelle.',
      en: 'Hesaflow turns your supplier documents into structured data, whatever their layout, with no manual entry.',
    },
    outcomes: {
      fr: [
        'Extraction quelle que soit la mise en page',
        'Un format de sortie unique et cohérent',
        'Contrôle humain là où c’est nécessaire',
      ],
      en: [
        'Extraction regardless of layout',
        'A single, consistent output format',
        'Human review where it matters',
      ],
    },
  },
];
