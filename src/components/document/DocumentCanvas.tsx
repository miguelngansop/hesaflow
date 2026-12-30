import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCw,
  type LucideIcon,
} from 'lucide-react';
import { rotateNormRect, type HighlightRequest } from './documentHighlight';
import { useDocumentHighlight } from './useDocumentHighlight';

// `pdfjs-dist` is pinned in package.json to the version react-pdf uses: the page and its
// worker refuse to talk to each other when versions differ.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

const ZOOM_LEVELS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
/** Width of an image at 100%, close to a letter page rendered by pdf.js. */
const IMAGE_WIDTH = 612;

const PageSpinner = () => (
  <div className="flex h-[620px] w-[480px] items-center justify-center text-slate-400 dark:text-gray-500">
    <Loader2 className="h-6 w-6 animate-spin" />
  </div>
);

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

const ToolButton: React.FC<ToolButtonProps> = ({ icon: Icon, label, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-gray-100"
  >
    <Icon className="h-4 w-4" />
  </button>
);

const Separator = () => <div className="mx-1.5 h-5 w-px bg-slate-200 dark:bg-slate-700" />;

interface RotatedImageProps {
  url: string;
  alt: string;
  width: number;
  rotation: number;
  /** Placed inside the rotated box, so it turns with the image. */
  children: React.ReactNode;
}

const RotatedImage: React.FC<RotatedImageProps> = ({ url, alt, width, rotation, children }) => {
  const [ratio, setRatio] = useState(0);
  const height = width * ratio;
  const isSideways = rotation % 180 !== 0;

  return (
    <div
      className="flex items-center justify-center"
      style={ratio ? { width: isSideways ? height : width, height: isSideways ? width : height } : undefined}
    >
      <div className="relative flex-shrink-0" style={{ width, transform: `rotate(${rotation}deg)` }}>
        <img
          src={url}
          alt={alt}
          className="block w-full"
          onLoad={event => setRatio(event.currentTarget.naturalHeight / event.currentTarget.naturalWidth)}
        />
        {children}
      </div>
    </div>
  );
};

interface DocumentCanvasProps {
  /** Address of a PDF or an image, usually a `blob:` one. */
  url: string;
  filename: string;
  isPdf: boolean;
  /** Value to show in the document. */
  highlight?: HighlightRequest | null;
  /** Drawn over the page, for example while it is being read. */
  overlay?: React.ReactNode;
}

/** Shows a PDF or an image, with its toolbar, and highlights a value in it. */
const DocumentCanvas: React.FC<DocumentCanvasProps> = ({ url, filename, isPdf, highlight = null, overlay }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // react-pdf reloads the document when this object changes.
  const file = useMemo(() => ({ url }), [url]);
  const pageCount = isPdf ? (pdf?.numPages ?? 0) : 1;
  const goToPage = (target: number) => setPage(Math.min(Math.max(1, target), pageCount || 1));

  const { active, pageRotation, scrollIntoView } = useDocumentHighlight({
    pdf,
    page,
    highlight,
    onPageChange: goToPage,
  });

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggleFullscreen = () =>
    document.fullscreenElement ? document.exitFullscreen() : containerRef.current?.requestFullscreen();

  const zoomBy = (step: 1 | -1) =>
    setZoom(current => {
      const index = ZOOM_LEVELS.indexOf(current) + step;
      return ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, Math.max(0, index))];
    });

  const download = () => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') goToPage(page + 1);
    if (event.key === 'ArrowLeft') goToPage(page - 1);
  };

  /** Rotations to apply to rectangles found in the text, and to those of the model. */
  const renderHighlight = (textRotation: number, modelRotation: number) => (
    <AnimatePresence>
      {highlight && active && (!isPdf || active.page === page) && (
        <motion.div
          key={highlight.key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none absolute inset-0 z-20"
        >
          {active.rects.map((original, i) => {
            const rect = rotateNormRect(original, active.source === 'text' ? textRotation : modelRotation);
            return (
              <motion.div
                key={i}
                ref={i === 0 ? scrollIntoView : undefined}
                initial={{ scale: 1.25, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                className="absolute rounded-[3px] border-[1.5px] border-blue-500 bg-blue-400/20 shadow-[0_0_0_3px_rgba(59,130,246,0.15),0_0_14px_rgba(59,130,246,0.35)]"
                style={{
                  left: `calc(${rect.x * 100}% - 3px)`,
                  top: `calc(${rect.y * 100}% - 2px)`,
                  width: `calc(${rect.w * 100}% + 6px)`,
                  height: `calc(${rect.h * 100}% + 4px)`,
                }}
              />
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const sheet = (key: string, content: React.ReactNode) => (
    <AnimatePresence mode="wait">
      <motion.div
        key={key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="relative overflow-hidden rounded-sm bg-white shadow-lg"
      >
        <AnimatePresence>{overlay}</AnimatePresence>
        {content}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={`Document ${filename}`}
      className="flex h-full flex-col bg-white focus:outline-none dark:bg-slate-900"
    >
      <div className="flex flex-shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 px-4 py-1.5 dark:border-slate-700">
        <ToolButton icon={ChevronLeft} label="Page précédente" onClick={() => goToPage(page - 1)} disabled={page <= 1} />
        <span className="whitespace-nowrap px-1 text-sm tabular-nums text-slate-600 dark:text-gray-300">
          {page} <span className="text-slate-400 dark:text-gray-500">sur {pageCount || '…'}</span>
        </span>
        <ToolButton
          icon={ChevronRight}
          label="Page suivante"
          onClick={() => goToPage(page + 1)}
          disabled={page >= pageCount}
        />
        <Separator />
        <ToolButton icon={Minus} label="Réduire" onClick={() => zoomBy(-1)} disabled={zoom === ZOOM_LEVELS[0]} />
        <button
          onClick={() => setZoom(1)}
          title="Revenir à 100 %"
          className="w-14 whitespace-nowrap text-center text-sm tabular-nums text-slate-600 transition-colors hover:text-slate-900 dark:text-gray-300 dark:hover:text-white"
        >
          {Math.round(zoom * 100)} %
        </button>
        <ToolButton icon={Plus} label="Agrandir" onClick={() => zoomBy(1)} disabled={zoom === ZOOM_LEVELS.at(-1)} />
        <Separator />
        <ToolButton icon={RotateCw} label="Pivoter" onClick={() => setRotation(r => (r + 90) % 360)} />
        <ToolButton icon={Download} label="Télécharger" onClick={download} />
        <ToolButton
          icon={isFullscreen ? Minimize : Maximize}
          label={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
          onClick={toggleFullscreen}
        />
        <span className="ml-auto flex min-w-0 items-center gap-1.5 pl-3 text-xs text-slate-400 dark:text-gray-500">
          <FileText className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="max-w-[180px] truncate">{filename}</span>
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-slate-100 dark:bg-slate-800">
        <div className="flex min-h-full w-max min-w-full items-start justify-center p-6">
          {isPdf ? (
            // Outside of the page animation: the document stays loaded when the page changes.
            <Document
              file={file}
              onLoadSuccess={loaded => {
                setPdf(loaded);
                setPage(1);
              }}
              loading={<PageSpinner />}
              error={<p className="p-10 text-sm text-red-600 dark:text-red-400">Impossible d'afficher ce PDF.</p>}
            >
              {pageRotation === null ? (
                <PageSpinner />
              ) : (
                sheet(
                  `${page}-${rotation}`,
                  <>
                    <Page
                      pageNumber={page}
                      scale={zoom}
                      rotate={(pageRotation + rotation) % 360}
                      renderAnnotationLayer={false}
                      renderTextLayer={false}
                    />
                    {renderHighlight(pageRotation + rotation, rotation)}
                  </>,
                )
              )}
            </Document>
          ) : (
            sheet(
              'image',
              <RotatedImage url={url} alt={filename} width={zoom * IMAGE_WIDTH} rotation={rotation}>
                {renderHighlight(0, 0)}
              </RotatedImage>,
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentCanvas;
