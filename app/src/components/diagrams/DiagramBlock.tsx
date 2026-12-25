import { motion } from 'framer-motion';
import { Check, Copy, Download, Maximize2, PencilLine } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { LiveIcon } from '../ice/LiveIcon';
import { cn } from '../../lib/cn';
import { usePrefersReducedMotion } from '../../lib/motion';
import { Button, buttonClass } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { CanvasView, parseCanvas } from './Canvas';
import { GraphView, parseGraph } from './Graph';
import { parsePlot, PlotView } from './Plot';
import { splitLines, type DiagramHeader } from './parse';
import { ArrayPlayer } from './ArrayPlayer';
import { DiagramViewer } from './DiagramViewer';
import { ArrayView, ChartView, frameOf, parseArray, parseChart, parseTree, TreeView } from './TreeArrayChart';
import { copySvg, downloadPng, downloadSvg, fileName, svgMarkup } from './exportDiagram';
import styles from './Diagrams.module.css';

import type { DiagramLanguage } from './languages';
import { parseStudyDiagram } from './study/player';
import { isStudyLanguage } from './study/source';
import { StudyDiagram } from './study/StudyDiagram';
export { DIAGRAM_LANGUAGES, isDiagramLanguage, type DiagramLanguage } from './languages';

/** player — массив с кодом по шагам: у него свой проигрыватель, «Увеличить» не нужно */
type Rendered = { header: Pick<DiagramHeader, 'title' | 'caption'>; view: ReactNode; player?: boolean } | { error: string };

function render(lang: DiagramLanguage, source: string): Rendered {
  try {
    if (isStudyLanguage(lang)) {
      const model = parseStudyDiagram(lang, source);
      return { header: model.header, view: <StudyDiagram key={source} model={model} />, player: true };
    }
    const lines = splitLines(source, lang);
    const { header } = lines;
    switch (lang) {
      case 'plot':
        return { header, view: <PlotView model={parsePlot(lines)} width={header.width} height={header.height} /> };
      case 'graph':
      case 'diagram':
        return { header, view: <GraphView model={parseGraph(lines, lang)} /> };
      case 'tree':
        return { header, view: <TreeView tree={parseTree(lines)} /> };
      case 'array': {
        const model = parseArray(lines, source);
        if (!model.steps || model.steps.length < 2) return { header, view: <ArrayView model={model} /> };
        // Код по шагам: живой проигрыватель; рядом скрытый кадр — для «SVG/PNG» и печати
        return {
          header,
          player: true,
          view: (
            <>
              <ArrayPlayer model={model} />
              <div className={styles.printFrame} data-export-frame>
                <ArrayView model={frameOf(model)} />
              </div>
            </>
          ),
        };
      }
      case 'chart':
        return { header, view: <ChartView model={parseChart(lines)} /> };
      case 'canvas':
        return { header, view: <CanvasView model={parseCanvas(lines)} /> };
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/** Текст ошибки диаграммы или undefined — конструктор подсвечивает строку из «Строка N: …» */
export function diagramError(lang: DiagramLanguage, source: string): string | undefined {
  const rendered = render(lang, source);
  return 'error' in rendered ? rendered.error : undefined;
}

/** Заголовок/подпись могут содержать формулы: «$A \cup B$ — закрашены оба круга» */
function InlineMath({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]} components={{ p: ({ children }) => <>{children}</> }}>
      {text}
    </ReactMarkdown>
  );
}

interface DiagramBlockProps {
  lang: DiagramLanguage;
  source: string;
  /** Ссылка «Редактировать» в конструктор — у диаграмм конспектов; в самом конструкторе не нужна */
  editable?: boolean;
}

/** Диаграмма из fenced-блока конспекта: ```plot, ```graph, ```diagram, ```tree, ```array, ```chart, ```canvas */
export function DiagramBlock({ lang, source, editable = true }: DiagramBlockProps) {
  const rendered = useMemo(() => render(lang, source), [lang, source]);
  const reduceMotion = usePrefersReducedMotion();
  const figureRef = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState({ open: false, markup: '' });

  if ('error' in rendered) {
    return (
      <figure className={styles.error}>
        <figcaption>Не удалось построить диаграмму: {rendered.error}</figcaption>
        <pre>
          <code>{source}</code>
        </pre>
      </figure>
    );
  }

  // Схема со вписанными цветами текущей темы — просмотр не зависит от стилей страницы
  const openZoom = () => {
    const svg = figureRef.current?.querySelector<SVGSVGElement>(`.${styles.canvas} svg`);
    if (svg) setZoom({ open: true, markup: svgMarkup(svg) });
  };

  return (
    <motion.figure
      ref={figureRef}
      className={styles.figure}
      data-spot
      data-lang={lang}
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
    >
      {(rendered.header.title || editable || !rendered.player) && (
        <div className={styles.head}>
          <div className={styles.title}>{rendered.header.title && <InlineMath text={rendered.header.title} />}</div>
          {(editable || !rendered.player) && (
            <div className={styles.corner} data-pdf-hide>
              {!rendered.player && <IconButton icon={Maximize2} label="Увеличить" size="sm" onClick={openZoom} />}
              {editable && (
                <Link
                  className={cn(buttonClass('ghost', 'sm'), 'ice-square')}
                  to="/diagrams"
                  state={{ lang, source }}
                  aria-label="Редактировать"
                  title="Редактировать"
                >
                  <LiveIcon icon={PencilLine} size={14} />
                </Link>
              )}
            </div>
          )}
        </div>
      )}
      {/* Широкая схема листается вбок: край, за которым есть ещё, гаснет */}
      <div className={styles.canvas} data-ice-fade>
        {rendered.view}
      </div>
      {rendered.header.caption && (
        <figcaption className={styles.caption}>
          <InlineMath text={rendered.header.caption} />
        </figcaption>
      )}
      {!editable && <DiagramTools figureRef={figureRef} name={fileName(rendered.header.title, lang)} />}
      {!rendered.player && (
        <DiagramViewer
          open={zoom.open}
          onClose={() => setZoom((current) => ({ ...current, open: false }))}
          title={rendered.header.title?.replace(/\$/g, '') || 'Схема'}
          markup={zoom.markup}
        />
      )}
    </motion.figure>
  );
}

interface DiagramToolsProps {
  figureRef: React.RefObject<HTMLElement | null>;
  name: string;
}

/** Экспорт текущего кадра из редактора. */
function DiagramTools({ figureRef, name }: DiagramToolsProps) {
  const [copied, setCopied] = useState(false);
  // Кадр массива с кодом лежит отдельно: в проигрывателе свои svg — иконки кнопок
  const svg = () =>
    figureRef.current?.querySelector<SVGSVGElement>('svg[data-study-current]') ??
    figureRef.current?.querySelector<SVGSVGElement>('[data-export-frame] svg') ??
    figureRef.current?.querySelector<SVGSVGElement>(`.${styles.canvas} svg`) ??
    null;
  const background = () => (figureRef.current ? getComputedStyle(figureRef.current).backgroundColor : '#ffffff');

  return (
    <div className={styles.tools} data-pdf-hide>
      <Button
        variant="ghost"
        size="sm"
        icon={copied ? Check : Copy}
        onClick={() => {
          const element = svg();
          if (element)
            void copySvg(element).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
        }}
      >
        {copied ? 'Скопировано' : 'Копировать SVG'}
      </Button>
      <Button variant="ghost" size="sm" icon={Download} onClick={() => svg() && downloadSvg(svg()!, name)}>
        SVG
      </Button>
      <Button variant="ghost" size="sm" icon={Download} onClick={() => svg() && void downloadPng(svg()!, name, background())}>
        PNG
      </Button>
    </div>
  );
}
