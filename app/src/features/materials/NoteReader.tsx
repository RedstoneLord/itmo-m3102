import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, List as ListIcon, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { useIceHighlight } from '../../components/ice/useIceHighlight';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { cn } from '../../lib/cn';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import { jumpTo } from '../../lib/smoothScroll';
import { cameBack } from '../../lib/useScrollMemory';
import type { LectureNote } from '../../types/models';
import { useLectureNotesStore } from './lectureNotesStore';
import { MarksList } from './NoteMarks';
import { LessonHits } from './LessonHits';
import { TextLookButton } from './TextLook';
import { compareLessons } from './noteOrder';
import { headingKey, lessonTitle, searchLessons } from './noteTopics';
import { currentPlace, goToHeading, headingAtTop, leap, returnToPlace, useLeap } from './readingPlace';
import { isRead, useReadingStore, type Reading } from './readingStore';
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
    // По месту, а не по появлению заголовков на экране: после прыжка в середину раздела его заголовка на экране нет
    let frame = 0;
    const locate = () => {
      frame = 0;
      const id = headingAtTop(container)?.id;
      if (id) setActiveId(id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(locate);
    };
    addEventListener('scroll', onScroll, { passive: true });
    let count = -1;
    const collect = () => {
      const headings = [...container.querySelectorAll<HTMLHeadingElement>('h2, h3')];
      if (headings.length === count) return;
      count = headings.length;
      headings.forEach((heading, index) => {
        if (!heading.id) heading.id = `toc-${index}`;
      });
      setItems(headings.map((heading) => ({ id: heading.id, text: headingText(heading), level: heading.tagName === 'H2' ? 2 : 3 })));
      setActiveId((current) => current || (headings[0]?.id ?? ''));
      onScroll();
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
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      mutations.disconnect();
      clearTimeout(timer);
    };
  }, [containerRef, contentKey]);

  return { items, activeId };
}

/** Тонкая полоса вверху — сколько конспекта уже прочитано */
export function ReadingProgress({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const target = targetRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const progress = total <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / total));
      // Мимо React: на каждый кадр прокрутки перерисовывать нечего
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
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
      <span ref={barRef} />
    </div>
  );
}

/** Сколько текста конспекта уже прошло через экран, 0–1. Тест и карточки под ним — не текст */
function shownShare(content: HTMLElement): number {
  const sections = content.querySelector('[data-lazy-layout]')?.children;
  const first = sections?.[0]?.getBoundingClientRect();
  const last = sections?.[sections.length - 1]?.getBoundingClientRect();
  if (!first || !last || last.bottom <= first.top) return 0;
  return Math.min(1, Math.max(0, (innerHeight - first.top) / (last.bottom - first.top)));
}

/** Открыл и сразу закрыл — не чтение */
const OPENED_MS = 4000;

/**
 * Запоминает, где читают: какая часть текста прошла через экран, какой раздел был последним и сколько от него пройдено.
 * Возвращает то, что было сохранено до открытия, — для «Продолжить».
 */
export function useReadingMemory(contentRef: RefObject<HTMLElement | null>, note: LectureNote, toc: { items: TocItem[]; activeId: string }) {
  const [before] = useState<Reading | undefined>(() => useReadingStore.getState().reads[note.id]);
  const section = toc.items.find((item) => item.id === toc.activeId)?.text;
  const sectionRef = useRef(section);
  useEffect(() => {
    sectionRef.current = section;
  }, [section]);

  useEffect(() => {
    let timer = 0;
    let settled = false;
    const save = () => {
      const content = contentRef.current;
      const place = content && currentPlace(content);
      useReadingStore.getState().saveReading(note.id, {
        at: new Date().toISOString(),
        done: content ? shownShare(content) : 0,
        section: place ? headingText(place.heading) : sectionRef.current,
        within: place?.within,
      });
    };
    const opened = window.setTimeout(() => {
      settled = true;
      save();
    }, OPENED_MS);
    // Когда остановились: во время прокрутки замеры и запись в localStorage только мешали бы ей
    const onScroll = () => {
      clearTimeout(timer);
      if (settled) timer = window.setTimeout(save, 300);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(opened);
      clearTimeout(timer);
      removeEventListener('scroll', onScroll);
    };
  }, [contentRef, note.id]);

  return before;
}

/** В дроби KaTeX кладёт знаменатель раньше числителя: не совпало по порядку — сравниваем набор букв */
const letters = (text: string) => [...headingKey(text)].sort().join('');
const findHeading = (items: TocItem[], text: string) =>
  items.find((item) => headingKey(item.text) === headingKey(text)) ?? items.find((item) => letters(item.text) === letters(text));

/** «Продолжить»: к той самой строке; место внутри раздела не записано — к его заголовку */
function resume(contentRef: RefObject<HTMLElement | null>, id: string, within: number | undefined) {
  const heading = document.getElementById(id);
  if (!heading || !contentRef.current) return;
  if (within === undefined) goToHeading(heading);
  else returnToPlace(contentRef.current, heading, within);
}

/**
 * Пришли по ссылке на раздел (?at=…): ждём, пока он отрисуется, и переходим к нему. Раздела нет — остаёмся в начале.
 * С `here` («Продолжить» в «Материалах») — не к заголовку, а к строке, на которой остановились. Туда же — когда вернулись
 * кнопкой «Назад» или обновили страницу
 */
export function useJumpToHeading(contentRef: RefObject<HTMLElement | null>, items: TocItem[], before: Reading | undefined) {
  const [params, setParams] = useSearchParams();
  const { key } = useLocation();
  const back = cameBack(key) && before?.section;
  const at = params.get('at') ?? (back || null);
  const within = back || params.has('here') ? before?.within : undefined;
  const target = at ? findHeading(items, at)?.id : undefined;
  useEffect(() => {
    if (!at) return undefined;
    const timer = window.setTimeout(
      () => {
        if (target) resume(contentRef, target, within);
        setParams({}, { replace: true });
      },
      target ? 150 : 6000,
    );
    return () => clearTimeout(timer);
  }, [contentRef, at, within, target, key, setParams]);
}

/** «Продолжить с раздела …» под заголовком конспекта, который не дочитали */
export function ContinueHere({
  before,
  items,
  contentRef,
}: {
  before: Reading | undefined;
  items: TocItem[];
  contentRef: RefObject<HTMLElement | null>;
}) {
  const [used, setUsed] = useState(false);
  const place = before?.section && !isRead(before) ? findHeading(items, before.section) : undefined;
  // Остановились в самом начале — продолжать неоткуда
  if (used || !place || (place === items[0] && !((before?.within ?? 0) >= 2))) return null;
  return (
    <button
      type="button"
      className={cn('ice-button', styles.continue)}
      onClick={() => {
        resume(contentRef, place.id, before?.within);
        setUsed(true);
      }}
    >
      Продолжить с раздела «{place.text}»
    </button>
  );
}

type SidebarTab = 'lectures' | 'toc' | 'marks';

const SIDEBAR_TABS: Record<SidebarTab, string> = { lectures: 'Занятия', toc: 'Разделы', marks: 'Пометки' };

const TAB_HIGHLIGHT = { items: ':scope > [role=tab]', selected: '[aria-selected=true]' };

/** Держит текущую строку длинного списка на виду. Прокручивает сам список, а не страницу */
function useKeepInView(listRef: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    // Подразделы ещё раскрываются — место строки известно после этого
    const timer = window.setTimeout(() => {
      const list = listRef.current;
      const row = list?.querySelector('[aria-current]');
      if (!list || !row) return;
      const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (top < list.clientHeight * 0.15 || top > list.clientHeight * 0.75) list.scrollTo({ top: list.scrollTop + top - list.clientHeight * 0.35 });
    }, 260);
    return () => clearTimeout(timer);
  }, [listRef, key]);
}

/** Сколько строк ещё удобно просматривать глазами; больше — появляется поиск */
const LONG_TOC = 20;

/** Содержание: главы видны все, подразделы — только у той, что читают. Пройденные главы бледнее */
function Contents({ toc, onJump }: { toc: { items: TocItem[]; activeId: string }; onJump: (id: string) => void }) {
  const listRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState('');
  useKeepInView(listRef, toc.activeId);

  const groups: { head?: TocItem; subs: TocItem[] }[] = [];
  for (const item of toc.items) {
    if (item.level === 2 || !groups.length) groups.push(item.level === 2 ? { head: item, subs: [] } : { subs: [item] });
    else groups.at(-1)!.subs.push(item);
  }
  const reading = groups.findIndex((group) => [group.head, ...group.subs].some((item) => item?.id === toc.activeId));
  const q = headingKey(query);

  const row = (item: TocItem, className?: string) => (
    <button
      key={item.id}
      type="button"
      className={cn(styles.tocItem, className)}
      aria-current={item.id === toc.activeId ? 'location' : undefined}
      onClick={() => onJump(item.id)}
    >
      {item.text}
    </button>
  );

  return (
    <>
      {toc.items.length > LONG_TOC && (
        <Input
          icon={Search}
          type="search"
          placeholder="Найти раздел"
          aria-label="Найти раздел"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <nav ref={listRef} className={styles.section} aria-label="Содержание">
        {q
          ? toc.items.filter((item) => headingKey(item.text).includes(q)).map((item) => row(item))
          : groups.map((group, index) => {
              const open = index === reading || groups.length === 1 || !group.head;
              return (
                <div key={group.head?.id ?? 'start'} className={cn(index < reading && styles.passed)}>
                  {group.head && row(group.head, styles.tocHead)}
                  {group.subs.length > 0 && (
                    <div className={cn(styles.subs, open && styles.subsOpen)} inert={!open}>
                      <div>{group.subs.map((item) => row(item, styles.tocSub))}</div>
                    </div>
                  )}
                </div>
              );
            })}
        {q && !toc.items.some((item) => headingKey(item.text).includes(q)) && <p className={styles.empty}>Такого раздела нет</p>}
      </nav>
    </>
  );
}

/** Занятия предмета, как в «Материалах»: номер и тема. Текущий конспект отмечен и сразу на виду */
function Siblings({ note, siblings, subjectName }: { note: LectureNote; siblings: LectureNote[]; subjectName?: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  useKeepInView(listRef, note.id);
  const kinds = [
    ['Лекции', siblings.filter((item) => item.lectureNumber.startsWith('Лекция'))],
    ['Практики', siblings.filter((item) => item.lectureNumber.startsWith('Практика'))],
    ['Вне занятий', siblings.filter((item) => !/^(Лекция|Практика)/.test(item.lectureNumber))],
  ] as const;

  return (
    <>
      <Input
        icon={Search}
        type="search"
        placeholder="Поиск в предмете"
        aria-label="Поиск в предмете"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div ref={listRef} className={styles.section}>
        {query.trim() ? (
          <LessonHits hits={searchLessons(siblings, query)} subjectName={() => subjectName ?? ''} />
        ) : (
          kinds.map(
            ([kind, items]) =>
              items.length > 0 && (
                <div key={kind} className={cn('ice-nav', styles.lesson)}>
                  <h3>{kind}</h3>
                  {items.map((item, index) => (
                    <Link key={item.id} to={`/materials/notes/${item.id}`} aria-current={item.id === note.id ? 'page' : undefined}>
                      {/\d/.test(item.lectureNumber) && (
                        <b>{items[index - 1]?.lectureNumber !== item.lectureNumber && item.lectureNumber.replace(/^\D+/, '').replace('-', '–')}</b>
                      )}
                      <span>
                        {lessonTitle([item], subjectName)}
                        {item.contentType === 'pdf' && ' (PDF)'}
                      </span>
                    </Link>
                  ))}
                </div>
              ),
          )
        )}
      </div>
    </>
  );
}

interface NoteWhereProps {
  toc: { items: TocItem[]; activeId: string };
  contentRef: RefObject<HTMLElement | null>;
  /** У PDF своего текста на странице нет — менять нечего */
  hasText: boolean;
  open: boolean;
  onOpen: () => void;
}

/** Узкий экран: полоска под шапкой — какой раздел сейчас читают (нажатие открывает содержание) и размер текста */
export function NoteWhere({ toc, contentRef, hasText, open, onOpen }: NoteWhereProps) {
  return (
    <div className={styles.where}>
      <button type="button" aria-label="Навигация по конспекту" aria-expanded={open} onClick={onOpen}>
        <LiveIcon icon={ListIcon} size={18} />
        <span>{toc.items.find((item) => item.id === toc.activeId)?.text ?? 'Занятия предмета'}</span>
      </button>
      {hasText && <TextLookButton contentRef={contentRef} />}
    </div>
  );
}

/** «Вернуться» после прыжка по содержанию или пометке. Стали читать дальше на новом месте — кнопка уходит сама */
export function LeapBack() {
  const { from, to, back } = useLeap();
  useEffect(() => {
    if (from === null) return undefined;
    const onScroll = () => {
      if (Math.abs(scrollY - to) > innerHeight * 2 || Math.abs(scrollY - from) < innerHeight / 2) useLeap.setState({ from: null });
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, [from, to]);
  useEffect(() => () => useLeap.setState({ from: null }), []);
  if (from === null) return null;
  return (
    <button
      type="button"
      className={cn('ice-button', styles.leapBack)}
      onClick={() => {
        jumpTo(from);
        back?.();
        useLeap.setState({ from: null });
      }}
    >
      <LiveIcon icon={from > to ? ArrowDown : ArrowUp} size={16} />
      Вернуться к чтению
    </button>
  );
}

interface NoteSidebarProps {
  note: LectureNote;
  subjectName?: string;
  siblings: LectureNote[];
  toc: { items: TocItem[]; activeId: string };
  /** Текст конспекта — по нему пометки находят своё место */
  contentRef: RefObject<HTMLElement | null>;
  /** На узком экране панель — шторка */
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Боковая панель читалки: содержание конспекта, занятия предмета и пометки */
export function NoteSidebar({ note, subjectName, siblings, toc, contentRef, open, onOpenChange }: NoteSidebarProps) {
  const [chosenTab, setTab] = useState<SidebarTab | null>(null);
  // Пока пользователь сам не выбрал вкладку: есть разделы — содержание, нет — занятия
  const tab = chosenTab ?? (toc.items.length > 1 ? 'toc' : 'lectures');
  const tabsRef = useRef<HTMLDivElement>(null);
  useIceHighlight(tabsRef, TAB_HIGHLIGHT, tab);
  const close = () => onOpenChange(false);

  function jump(id: string) {
    const heading = document.getElementById(id);
    close();
    if (heading) leap(contentRef.current, () => goToHeading(heading));
  }

  return (
    <>
      {open && <div className={styles.backdrop} onClick={close} />}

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
          {note.contentType === 'markdown' && <TextLookButton contentRef={contentRef} className={styles.look} />}
          <IconButton className={styles.close} icon={X} label="Закрыть" onClick={close} />
        </div>

        {tab === 'marks' ? (
          <div className={styles.section}>
            <MarksList noteId={note.id} contentRef={contentRef} onJump={close} />
          </div>
        ) : tab === 'lectures' ? (
          <Siblings note={note} siblings={siblings} subjectName={subjectName} />
        ) : toc.items.length === 0 ? (
          <p className={styles.empty}>
            {note.contentType === 'pdf'
              ? 'Оглавление PDF пока недоступно в боковой панели — оно есть внутри самого документа.'
              : 'В этом конспекте нет разделов'}
          </p>
        ) : (
          <Contents toc={toc} onJump={jump} />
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
