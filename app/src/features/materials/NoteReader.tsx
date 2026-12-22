import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, List as ListIcon, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { useIceHighlight } from '../../components/ice/useIceHighlight';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { cn } from '../../lib/cn';
import { SPRING_SNAPPY } from '../../lib/motion';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import type { LectureNote } from '../../types/models';
import { useLectureNotesStore } from './lectureNotesStore';
import { MarksList } from './NoteMarks';
import { compareLessons } from './noteOrder';
import styles from './NoteReader.module.css';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Конспекты того же предмета и той же папки, по порядку занятий — для навигации и «пред./след.» */
export function useSiblingNotes(note: LectureNote): LectureNote[] {
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  return notes.filter((item) => !item.archived && item.subjectId === note.subjectId).sort(compareLessons);
}

/** Текст заголовка без MathML-копии формулы: KaTeX кладёт в DOM картинку формулы, MathML и исходную запись, textContent склеил бы все три */
export function headingText(heading: Element): string {
  const copy = heading.cloneNode(true) as Element;
  copy.querySelectorAll('.katex-mathml').forEach((node) => node.remove());
  return copy.textContent?.trim() ?? '';
}

/**
 * Заголовки h2/h3 отрисованного конспекта + какой из них сейчас читается. Берём из DOM, а не из
 * markdown: так текст совпадает с тем, что видно (формулы, жирный), а id ставим сами.
 */
export function useToc(containerRef: RefObject<HTMLElement | null>, contentKey: string): { items: TocItem[]; activeId: string } {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-72px 0px -65% 0px' },
    );
    let count = -1;
    const collect = () => {
      const headings = [...container.querySelectorAll<HTMLHeadingElement>('h2, h3')];
      if (headings.length === count) return;
      count = headings.length;
      headings.forEach((heading, index) => {
        if (!heading.id) heading.id = `toc-${index}`;
        observer.observe(heading);
      });
      setItems(headings.map((heading) => ({ id: heading.id, text: headingText(heading), level: heading.tagName === 'H2' ? 2 : 3 })));
      setActiveId((current) => current || (headings[0]?.id ?? ''));
    };
    collect();
    // Конспект рисуется по разделам — оглавление дополняется, когда появляются новые заголовки
    let timer = 0;
    const mutations = new MutationObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(collect, 150);
    });
    mutations.observe(container, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
      clearTimeout(timer);
    };
  }, [containerRef, contentKey]);

  return { items, activeId };
}

/** Тонкая полоса вверху — сколько конспекта уже прочитано */
export function ReadingProgress({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const target = targetRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      setProgress(total <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / total)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Текст догружается уже после первого счёта: пока он короткий, выходило «прочитано всё»
    const observer = new ResizeObserver(schedule);
    if (targetRef.current) observer.observe(targetRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [targetRef]);

  return (
    <div className={styles.progress} aria-hidden>
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

type SidebarTab = 'lectures' | 'toc' | 'marks';

const SIDEBAR_TABS: Record<SidebarTab, string> = { lectures: 'Лекции', toc: 'Разделы', marks: 'Пометки' };

const TAB_HIGHLIGHT = { items: ':scope > [role=tab]', selected: '[aria-selected=true]' };

interface NoteSidebarProps {
  note: LectureNote;
  siblings: LectureNote[];
  toc: { items: TocItem[]; activeId: string };
  /** Текст конспекта — по нему пометки находят своё место */
  contentRef: RefObject<HTMLElement | null>;
}

/** Боковая панель читалки, как на сайте группы: «Лекции» предмета и «Содержание» с текущим разделом */
export function NoteSidebar({ note, siblings, toc, contentRef }: NoteSidebarProps) {
  const [chosenTab, setTab] = useState<SidebarTab | null>(null);
  // Пока пользователь сам не выбрал вкладку: есть разделы — «Содержание», нет — «Лекции»
  const tab = chosenTab ?? (toc.items.length > 1 ? 'toc' : 'lectures');
  const [open, setOpen] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  useIceHighlight(tabsRef, TAB_HIGHLIGHT, tab);
  const [query, setQuery] = useState('');

  useEffect(() => setOpen(false), [note.id]);

  const q = query.trim().toLowerCase().replace(/ё/g, 'е');
  const filtered = siblings.filter((item) => `${item.lectureNumber} ${item.title}`.toLowerCase().replace(/ё/g, 'е').includes(q));
  const groups = new Map<string, LectureNote[]>();
  for (const item of filtered) groups.set(item.lectureNumber, [...(groups.get(item.lectureNumber) ?? []), item]);

  function jump(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setOpen(false);
  }

  return (
    <>
      <button type="button" className={styles.fab} aria-label="Навигация по конспекту" aria-expanded={open} onClick={() => setOpen(true)}>
        <ListIcon size={20} strokeWidth={1.75} aria-hidden />
      </button>
      {open && <div className={styles.backdrop} onClick={() => setOpen(false)} />}

      <aside className={cn(styles.side, open && styles.open)} aria-label="Навигация по конспекту">
        <div className={styles.head}>
          <div
            ref={tabsRef}
            className={cn('ice-tabs ice-highlighted', styles.tabs)}
            role="tablist"
            aria-label="Что показать"
            onKeyDown={(event) => onRovingKeyDown(event, Object.keys(SIDEBAR_TABS) as SidebarTab[], tab, setTab)}
          >
            {(Object.keys(SIDEBAR_TABS) as SidebarTab[]).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                tabIndex={tab === value ? 0 : -1}
                onClick={() => setTab(value)}
              >
                {SIDEBAR_TABS[value]}
              </button>
            ))}
          </div>
          <IconButton className={styles.close} icon={X} label="Закрыть" onClick={() => setOpen(false)} />
        </div>

        {tab === 'marks' ? (
          <div className={styles.section}>
            <MarksList noteId={note.id} contentRef={contentRef} onJump={() => setOpen(false)} />
          </div>
        ) : tab === 'lectures' ? (
          <div className={styles.section}>
            <Input
              icon={Search}
              type="search"
              placeholder="Поиск в предмете"
              aria-label="Поиск в предмете"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {[...groups].map(([lesson, items]) => (
              <div key={lesson} className={cn('ice-nav', styles.lesson)}>
                <h3>{lesson}</h3>
                {items.map((item) => (
                  <Link key={item.id} to={`/materials/notes/${item.id}`} aria-current={item.id === note.id ? 'page' : undefined}>
                    {item.title}
                  </Link>
                ))}
              </div>
            ))}
            {groups.size === 0 && <p className={styles.empty}>Ничего не найдено</p>}
          </div>
        ) : (
          <nav className={styles.section} aria-label="Содержание">
            {toc.items.length === 0 && (
              <p className={styles.empty}>
                {note.contentType === 'pdf'
                  ? 'Оглавление PDF пока недоступно в боковой панели — оно есть внутри самого документа.'
                  : 'В этом конспекте нет разделов'}
              </p>
            )}
            {toc.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn(styles.tocItem, item.level === 3 && styles.tocSub, item.id === toc.activeId && styles.tocActive)}
                onClick={() => jump(item.id)}
              >
                {item.id === toc.activeId && <motion.span layoutId="note-toc-ink" className={styles.tocInk} transition={SPRING_SNAPPY} />}
                {item.text}
              </button>
            ))}
          </nav>
        )}
      </aside>
    </>
  );
}

/** «← Предыдущий / Следующий →» в конце конспекта */
export function NotePager({ note, siblings }: { note: LectureNote; siblings: LectureNote[] }) {
  const index = siblings.findIndex((item) => item.id === note.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  if (!previous && !next) return null;

  return (
    <nav className={styles.pager} aria-label="Соседние конспекты">
      {previous ? (
        <Link to={`/materials/notes/${previous.id}`} className={styles.pagerLink}>
          <LiveIcon icon={ArrowLeft} size={18} />
          <span>
            <small>{previous.lectureNumber}</small>
            <strong>{previous.title}</strong>
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link to={`/materials/notes/${next.id}`} className={cn(styles.pagerLink, styles.pagerNext)}>
          <span>
            <small>{next.lectureNumber}</small>
            <strong>{next.title}</strong>
          </span>
          <LiveIcon icon={ArrowRight} size={18} />
        </Link>
      )}
    </nav>
  );
}
