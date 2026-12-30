import type { Localized } from './localized';

export type Block =
  | { type: 'p' | 'h2'; text: Localized }
  | { type: 'list'; items: Localized<string[]> }
  | { type: 'quote'; text: Localized; author?: string }
  /** One cell per column in each row. */
  | { type: 'table'; headers: Localized<string[]>; rows: Array<Localized<string[]>> };

export interface Author {
  name: string;
  role: Localized;
  linkedin: string;
  avatar: string;
}

export interface BlogPost {
  slug: string;
  category: Localized;
  title: Localized;
  excerpt: Localized;
  date: Localized;
  /** YYYY-MM-DD, for search engines. */
  dateISO: string;
  /** Header picture, also used when the post is shared. */
  image: string;
  readMinutes: number;
  author: Author;
  body: Block[];
}

const REGIS: Author = {
  name: 'Régis Armel Ngansop',
  role: { fr: 'Fondateur, Softly Design', en: 'Founder, Softly Design' },
  linkedin: 'https://www.linkedin.com/in/miguengansop/',
  avatar: '/authors/regis.jpg',
};

/** Run `npm run sitemap` after adding a post. */
export const blogPosts: BlogPost[] = [
  {
    slug: 'lire-vos-factures-ocr-vs-ia-vision',
    category: { fr: 'Coulisses', en: 'Behind the scenes' },
    title: {
      fr: 'Comment on lit vraiment vos factures : OCR classique ou IA de vision',
      en: 'How we actually read your invoices: classic OCR vs. vision AI',
    },
    excerpt: {
      fr: 'Deux façons de transformer une facture en données. L’une lit des caractères, l’autre comprend le document. Voici pourquoi cette différence change la précision de votre comptabilité fournisseurs.',
      en: 'Two ways to turn an invoice into data. One reads characters, the other understands the document. Here is why that difference changes the accuracy of your accounts payable.',
    },
    date: { fr: '16 juillet 2026', en: 'Jul 16, 2026' },
    dateISO: '2026-07-16',
    image: '/blog/lire-vos-factures-ocr-vs-ia-vision.jpg',
    readMinutes: 9,
    author: REGIS,
    body: [
      {
        type: 'p',
        text: {
          fr: 'Quand une facture fournisseur arrive dans Hesaflow, la vraie question technique n’est pas « peut-on lire le texte ? » — presque tout le monde sait faire ça. La question, c’est « peut-on comprendre ce que chaque chiffre veut dire ? ». Derrière ce détail se cache un choix d’ingénierie qui décide de la précision de votre comptabilité. Deux familles de technologies s’affrontent : l’OCR classique et l’IA de vision. Voici honnêtement ce qui les sépare, et pourquoi nous avons tranché.',
          en: 'When a supplier invoice lands in Hesaflow, the real technical question isn’t “can we read the text?” — almost everyone can do that. The question is “can we understand what each number means?”. Behind that detail sits an engineering choice that decides how accurate your books will be. Two families of technology compete here: classic OCR and vision AI. Here is, honestly, what sets them apart — and why we made our call.',
        },
      },
      { type: 'h2', text: { fr: 'Deux philosophies pour lire un document', en: 'Two philosophies for reading a document' } },
      {
        type: 'p',
        text: {
          fr: 'L’OCR (reconnaissance optique de caractères) existe depuis des décennies et il est très bon à une chose : convertir des pixels en caractères, avec la position exacte de chaque mot sur la page. Il vous dira « il y a le texte 1 250,00 $ à tel endroit ». Ce qu’il ne vous dira pas, c’est que ce montant est une surcharge carburant plutôt qu’un sous-total ou une taxe. L’OCR lit ; il ne comprend pas.',
          en: 'OCR (optical character recognition) has been around for decades and it is excellent at one thing: turning pixels into characters, with the exact position of each word on the page. It will tell you “there is the text $1,250.00 at this spot”. What it won’t tell you is that this amount is a fuel surcharge rather than a subtotal or a tax. OCR reads; it does not understand.',
        },
      },
      {
        type: 'p',
        text: {
          fr: 'L’IA de vision part de l’autre bout du problème. Au lieu de découper la page en caractères puis d’essayer de recoller le sens, elle regarde la facture comme le ferait un membre de votre équipe comptable et associe directement chaque valeur au bon champ : ce nombre est le total, celui-ci la TPS, cette ligne un frais de détention. Le sens est là dès le départ, quel que soit le fournisseur.',
          en: 'Vision AI starts from the other end of the problem. Instead of slicing the page into characters and then trying to glue meaning back on, it looks at the invoice the way someone on your accounting team would and maps each value straight to the right field: this number is the total, this one is GST, that line is a detention fee. The meaning is there from the start, whatever the supplier.',
        },
      },
      { type: 'h2', text: { fr: 'L’OCR classique : des pixels vers des caractères', en: 'Classic OCR: from pixels to characters' } },
      {
        type: 'p',
        text: {
          fr: 'La grande force de l’OCR, c’est sa précision géométrique. Il sait au pixel près d’où vient chaque mot. C’est déterministe : le même document donnera toujours exactement le même texte, sans surprise ni invention. Et il peut tourner entièrement sur votre propre matériel, sans qu’aucune donnée ne quitte vos murs.',
          en: 'OCR’s great strength is geometric precision. It knows, down to the pixel, where every word comes from. It is deterministic: the same document always yields exactly the same text, no surprises, nothing invented. And it can run entirely on your own hardware, without any data leaving your walls.',
        },
      },
      {
        type: 'p',
        text: {
          fr: 'Le problème arrive juste après. Une fois le texte et ses coordonnées obtenus, il faut encore décider quel bloc de texte correspond à quel champ. Sur une facture, cela veut dire écrire des règles : « le numéro de facture est en haut à droite », « le total est le dernier montant de la colonne de droite ». Ces règles marchent… jusqu’au fournisseur suivant, qui range tout autrement. Multipliez par des centaines de mises en page et l’entretien devient un puits sans fond.',
          en: 'The trouble comes right after. Once you have the text and its coordinates, you still have to decide which block of text maps to which field. On an invoice, that means writing rules: “the invoice number is top-right”, “the total is the last amount in the right column”. Those rules work… until the next supplier, who lays everything out differently. Multiply that by hundreds of layouts and the upkeep becomes a bottomless pit.',
        },
      },
      { type: 'h2', text: { fr: 'L’IA de vision : regarder et comprendre', en: 'Vision AI: look and understand' } },
      {
        type: 'p',
        text: {
          fr: 'L’IA de vision fait ce travail de mappage « dans sa tête ». Elle a vu tellement de documents qu’elle reconnaît un numéro de facture qu’il soit en haut, en bas, encadré ou noyé dans un pavé d’adresse. Elle relie un montant à son libellé même quand ils sont séparés par la moitié de la page. Elle n’a pas besoin d’une règle par fournisseur, parce qu’elle raisonne sur le sens plutôt que sur la position.',
          en: 'Vision AI does that mapping work “in its head”. It has seen so many documents that it recognizes an invoice number whether it sits at the top, the bottom, in a box or buried in an address block. It links an amount to its label even when they are half a page apart. It needs no per-supplier rule, because it reasons about meaning rather than position.',
        },
      },
      {
        type: 'p',
        text: {
          fr: 'C’est surtout vrai pour l’extraction ligne par ligne, le point le plus difficile d’une facture de transport ou de distribution. Chaque ligne doit être comprise : transport, détention, surcharge carburant, frais de manutention, TPS, TVQ. L’OCR vous rend une grille de texte qu’il faut réassembler à la main ; la vision restitue directement chaque ligne avec son libellé, sa quantité et son montant.',
          en: 'That is especially true for line-by-line extraction, the hardest part of a transport or distribution invoice. Every line has to be understood: freight, detention, fuel surcharge, handling fees, GST, QST. OCR hands you a grid of text you must reassemble by hand; vision returns each line directly, with its label, quantity and amount.',
        },
      },
      { type: 'h2', text: { fr: 'Le match, critère par critère', en: 'The matchup, criterion by criterion' } },
      {
        type: 'table',
        headers: {
          fr: ['Critère', 'OCR classique', 'IA de vision'],
          en: ['Criterion', 'Classic OCR', 'Vision AI'],
        },
        rows: [
          {
            fr: ['Comprendre le sens', 'Lit les caractères sans savoir ce qu’ils désignent', 'Relie chaque valeur au bon champ, comme un lecteur humain'],
            en: ['Understanding meaning', 'Reads characters without knowing what they refer to', 'Maps each value to the right field, like a human reader'],
          },
          {
            fr: ['Variété des mises en page', 'Fragile : souvent une règle à écrire par fournisseur', 'S’adapte à des centaines de modèles sans règle codée'],
            en: ['Layout variety', 'Fragile: often one rule to write per supplier', 'Adapts to hundreds of layouts with no hard-coded rule'],
          },
          {
            fr: ['Coordonnées précises', 'Position au pixel de chaque mot', 'Zone approximative, moins millimétrée'],
            en: ['Precise coordinates', 'Pixel-level position of every word', 'Approximate zone, less millimetric'],
          },
          {
            fr: ['Déterminisme', 'Résultat identique à chaque passage', 'Variabilité possible : des garde-fous sont nécessaires'],
            en: ['Determinism', 'Identical result on every run', 'Some variability: guardrails are required'],
          },
          {
            fr: ['Documents dégradés', 'Sensible aux tampons, rotations et scans médiocres', 'Plus tolérante au bruit visuel'],
            en: ['Degraded documents', 'Sensitive to stamps, rotation and poor scans', 'More tolerant to visual noise'],
          },
          {
            fr: ['Extraction ligne par ligne', 'Rend du texte brut à réassembler', 'Comprend chaque ligne : transport, détention, surcharge, taxes'],
            en: ['Line-by-line extraction', 'Returns raw text to reassemble', 'Understands each line: freight, detention, surcharge, taxes'],
          },
          {
            fr: ['Coût par document', 'Faible', 'Plus élevé'],
            en: ['Cost per document', 'Low', 'Higher'],
          },
          {
            fr: ['Confidentialité', 'Traitement 100 % local possible', 'Traitement par modèle, encadré (PIPEDA, Loi 25)'],
            en: ['Privacy', '100% on-premise processing possible', 'Model-based processing, governed (PIPEDA, Law 25)'],
          },
        ],
      },
      { type: 'h2', text: { fr: 'Pourquoi la vision l’emporte sur des factures', en: 'Why vision wins on invoices' } },
      {
        type: 'p',
        text: {
          fr: 'Pour beaucoup de documents très normalisés — un formulaire identique reçu par milliers d’exemplaires — l’OCR seul suffit et coûte moins cher. Mais une facture fournisseur n’est presque jamais normalisée. Le problème dur, ce sont ces deux choses réunies : une variété quasi infinie de fournisseurs et l’obligation de comprendre chaque ligne. C’est exactement là que l’approche « lire les pixels puis deviner le sens avec des règles » se casse.',
          en: 'For many highly standardized documents — an identical form received by the thousand — OCR alone is enough and cheaper. But a supplier invoice is almost never standardized. The hard problem is these two things combined: a near-infinite variety of suppliers and the need to understand every line. That is exactly where the “read the pixels, then guess the meaning with rules” approach breaks.',
        },
      },
      {
        type: 'p',
        text: {
          fr: 'La vision ne supprime pas la difficulté, elle la déplace au bon endroit : le mappage est fait par un modèle qui a appris à lire des documents, pas par une pile de règles fragiles que quelqu’un doit maintenir fournisseur après fournisseur. Résultat, un nouveau fournisseur n’est plus un projet — c’est juste un document de plus.',
          en: 'Vision doesn’t remove the difficulty, it moves it to the right place: the mapping is done by a model that learned to read documents, not by a stack of brittle rules someone has to maintain supplier after supplier. As a result, a new supplier is no longer a project — it’s just one more document.',
        },
      },
      { type: 'h2', text: { fr: 'Ce que l’OCR garde pour lui', en: 'What OCR keeps for itself' } },
      {
        type: 'p',
        text: {
          fr: 'Soyons justes : l’OCR conserve deux vrais avantages. D’abord les coordonnées au pixel, utiles pour surligner exactement d’où vient une valeur dans le document original — pratique quand un contrôleur veut vérifier une ligne en un coup d’œil. Ensuite le traitement 100 % local, un argument de souveraineté sérieux quand la conformité l’exige. La nuance honnête, c’est que ces avantages ne valent que si vous en avez réellement besoin : un surlignage au pixel n’a d’intérêt que si vous en faites quelque chose, et le tout-local n’est décisif que lorsque la donnée ne doit jamais sortir.',
          en: 'Let’s be fair: OCR keeps two genuine advantages. First, pixel-level coordinates, useful to highlight exactly where a value comes from in the original document — handy when a reviewer wants to check a line at a glance. Second, fully local processing, a serious sovereignty argument when compliance demands it. The honest nuance is that these advantages only matter if you actually need them: pixel-perfect highlighting is worth something only if you do something with it, and fully-local processing is decisive only when the data must never leave.',
        },
      },
      { type: 'h2', text: { fr: 'Le verdict de Hesaflow', en: 'Hesaflow’s verdict' } },
      {
        type: 'p',
        text: {
          fr: 'Pour extraire des factures variées avec leurs lignes, la vision l’emporte, nettement. C’est pourquoi Hesaflow mise sur une approche vision-first : chaque ligne est comprise, pas seulement transcrite. L’OCR reste pertinent pour des besoins précis — le pixel-perfect et le tout-local — et nous ne prétendons pas le contraire. Mais pour la promesse qui compte vraiment pour une PME — sortir des données fiables de n’importe quelle facture, sans écrire une règle par fournisseur — c’est la compréhension qui fait la différence.',
          en: 'To extract varied invoices with their line items, vision wins, clearly. That is why Hesaflow bets on a vision-first approach: every line is understood, not just transcribed. OCR remains relevant for specific needs — pixel-perfect and fully-local — and we won’t pretend otherwise. But for the promise that truly matters to an SMB — getting reliable data out of any invoice, without writing a rule per supplier — understanding is what makes the difference.',
        },
      },
      {
        type: 'quote',
        text: {
          fr: 'Lire une facture, ce n’est pas transcrire des caractères. C’est comprendre ce que chaque ligne veut dire.',
          en: 'Reading an invoice isn’t transcribing characters. It’s understanding what each line means.',
        },
        author: REGIS.name,
      },
      { type: 'h2', text: { fr: 'Rien n’entre en comptabilité sans un humain', en: 'Nothing hits the books without a human' } },
      {
        type: 'p',
        text: {
          fr: 'Comprendre n’est pas synonyme d’aveugle confiance. Le modèle indique son niveau de confiance, un champ sans score est signalé comme non évalué, et rien n’entre dans votre comptabilité sans une validation humaine sur les cas qui le méritent. La vision fait le gros du travail ; votre équipe garde le dernier mot. Et parce qu’il s’agit de PME canadiennes, les données sont traitées dans le respect de PIPEDA et de la Loi 25 — la précision ne se paie pas au prix de la conformité.',
          en: 'Understanding is not the same as blind trust. The model states how confident it is, a field without a score is shown as not scored, and nothing enters your books without human validation on the cases that deserve it. Vision does the heavy lifting; your team keeps the final say. And because this is about Canadian SMBs, data is processed in line with PIPEDA and Law 25 — accuracy never comes at the expense of compliance.',
        },
      },
    ],
  },
  {
    slug: 'automatiser-comptabilite-fournisseurs',
    category: { fr: 'Produit', en: 'Product' },
    title: {
      fr: '5 façons d’automatiser votre comptabilité fournisseurs',
      en: '5 ways to automate your accounts payable',
    },
    excerpt: {
      fr: 'De la réception des factures à leur paiement, découvrez où l’automatisation crée le plus de valeur.',
      en: 'From invoice intake to payment, discover where automation creates the most value.',
    },
    date: { fr: '12 juin 2026', en: 'Jun 12, 2026' },
    dateISO: '2026-06-12',
    image: '/blog/automatiser-comptabilite-fournisseurs.jpg',
    readMinutes: 6,
    author: REGIS,
    body: [
      {
        type: 'p',
        text: {
          fr: 'La comptabilité fournisseurs reste l’un des processus les plus chronophages des équipes finance. Chaque facture demande une saisie, un rapprochement et une validation manuelle. L’automatisation change la donne à chaque étape.',
          en: 'Accounts payable is still one of the most time-consuming processes for finance teams. Every invoice requires manual entry, matching and approval. Automation changes the game at each step.',
        },
      },
      { type: 'h2', text: { fr: '1. La réception centralisée', en: '1. Centralized intake' } },
      {
        type: 'p',
        text: {
          fr: 'Toutes les factures arrivent au même endroit, déposées par lot ou envoyées par l’API, quel que soit le fournisseur. Plus de pièces jointes perdues dans les boîtes personnelles.',
          en: 'Every invoice lands in the same place, dropped in batches or sent through the API, regardless of the supplier. No more attachments lost in personal inboxes.',
        },
      },
      { type: 'h2', text: { fr: '2. L’extraction intelligente', en: '2. Smart extraction' } },
      {
        type: 'p',
        text: {
          fr: 'Les montants, dates, références et lignes de tableau sont extraits automatiquement, avec un score de confiance par champ.',
          en: 'Amounts, dates, references and table rows are extracted automatically, with a confidence score per field.',
        },
      },
      {
        type: 'list',
        items: {
          fr: [
            'Moins de temps passé à la saisie',
            'Moins d’erreurs de recopie',
            'Validation humaine ciblée sur les cas douteux',
          ],
          en: [
            'Less time spent on data entry',
            'Fewer transcription errors',
            'Human review targeted at doubtful cases only',
          ],
        },
      },
      {
        type: 'quote',
        text: {
          fr: 'L’objectif n’est pas de remplacer l’humain, mais de lui rendre les heures perdues sur la saisie.',
          en: 'The goal isn’t to replace people, but to give them back the hours lost to data entry.',
        },
        author: REGIS.name,
      },
    ],
  },
  {
    slug: 'ocr-vs-llm-extraction',
    category: { fr: 'Guide', en: 'Guide' },
    title: {
      fr: 'OCR ou LLM : quelle approche pour l’extraction de données ?',
      en: 'OCR vs LLM: which approach for data extraction?',
    },
    excerpt: {
      fr: 'Reconnaissance de caractères classique ou modèles de langage : comprendre les forces de chaque approche.',
      en: 'Classic character recognition or language models: understanding the strengths of each approach.',
    },
    date: { fr: '3 juin 2026', en: 'Jun 3, 2026' },
    dateISO: '2026-06-03',
    image: '/blog/ocr-vs-llm-extraction.jpg',
    readMinutes: 8,
    author: REGIS,
    body: [
      {
        type: 'p',
        text: {
          fr: 'L’OCR transforme une image en texte. Les modèles de langage, eux, comprennent le sens et la structure du document. Les deux ne s’opposent pas : ils se complètent.',
          en: 'OCR turns an image into text. Language models, on the other hand, understand the meaning and structure of the document. The two aren’t rivals — they complement each other.',
        },
      },
      { type: 'h2', text: { fr: 'Ce que l’OCR fait bien', en: 'What OCR does well' } },
      {
        type: 'p',
        text: {
          fr: 'Rapide, déterministe et peu coûteux sur des documents propres et normalisés. Idéal pour du texte dense et régulier.',
          en: 'Fast, deterministic and cheap on clean, standardized documents. Ideal for dense, regular text.',
        },
      },
      { type: 'h2', text: { fr: 'Là où le LLM excelle', en: 'Where the LLM shines' } },
      {
        type: 'p',
        text: {
          fr: 'Un modèle de vision comprend une facture même si sa mise en page varie. Il relie un montant à son libellé, gère les tableaux et s’adapte sans règle codée en dur.',
          en: 'A vision model understands an invoice even when its layout varies. It links an amount to its label, handles tables and adapts without hard-coded rules.',
        },
      },
      {
        type: 'quote',
        text: {
          fr: 'La bonne question n’est pas « OCR ou LLM », mais « comment orchestrer les deux ».',
          en: 'The right question isn’t “OCR or LLM”, but “how to orchestrate both”.',
        },
        author: REGIS.name,
      },
    ],
  },
  {
    slug: 'configurer-webhook-hesaflow',
    category: { fr: 'Tutoriel', en: 'Tutorial' },
    title: {
      fr: 'Configurer un webhook Hesaflow en 5 minutes',
      en: 'Set up a Hesaflow webhook in 5 minutes',
    },
    excerpt: {
      fr: 'Poussez chaque résultat d’extraction vers vos outils en temps réel, sans écrire de code d’intégration.',
      en: 'Push every extraction result to your tools in real time, without writing integration code.',
    },
    date: { fr: '28 mai 2026', en: 'May 28, 2026' },
    dateISO: '2026-05-28',
    image: '/blog/configurer-webhook-hesaflow.jpg',
    readMinutes: 4,
    author: REGIS,
    body: [
      {
        type: 'p',
        text: {
          fr: 'Un webhook envoie automatiquement les données extraites vers l’URL de votre choix dès qu’un document est lu. Voici comment le mettre en place.',
          en: 'A webhook automatically sends extracted data to the URL of your choice as soon as a document has been read. Here’s how to set it up.',
        },
      },
      { type: 'h2', text: { fr: 'Les étapes', en: 'The steps' } },
      {
        type: 'list',
        items: {
          fr: [
            'Ouvrez l’onglet Intégration de votre instance',
            'Ajoutez l’URL de votre endpoint et un secret de signature',
            'Lisez le champ « event » : extraction.completed, extraction.invalid (un champ obligatoire manque) ou extraction.failed',
            'Envoyez un test et vérifiez la charge utile reçue',
          ],
          en: [
            'Open the Integration tab of your instance',
            'Add your endpoint URL and a signing secret',
            'Read the “event” field: extraction.completed, extraction.invalid (a required field is missing) or extraction.failed',
            'Send a test and check the received payload',
          ],
        },
      },
      {
        type: 'p',
        text: {
          fr: 'Avec un secret, chaque appel porte l’en-tête « X-Hesaflow-Signature: sha256=<hex> » : l’empreinte HMAC-SHA256 du corps brut de la requête. Recalculez-la de votre côté avant de lire les données. En cas d’échec temporaire, l’appel est rejoué plusieurs fois.',
          en: 'With a secret, every call carries the header “X-Hesaflow-Signature: sha256=<hex>”: the HMAC-SHA256 of the raw request body. Compute it on your side before reading the data. On temporary failure, the call is retried several times.',
        },
      },
    ],
  },
];

export const getBlogPost = (slug: string) => blogPosts.find(post => post.slug === slug);
