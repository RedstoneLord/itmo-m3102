import type { LucideIcon } from 'lucide-react';
import { icon, icons, mountIcons, playIcon, restIcon } from '../../ice/icons.js';

/**
 * Живые иконки набора Ice для сайта. Грузятся отдельно, когда страница уже показана (LiveIcon.tsx).
 * Рисунки набора и lucide — одни и те же контуры, поэтому подмена незаметна: иконка просто начинает двигаться.
 */

type Motion = Record<string, unknown>;
/** Какие линии рисунка двигаются вместе (номера по порядку в lucide) и как. Движение — в записи набора, см. icon-set.js */
type Moves = [parts: number[], motion: Motion][];

const nudge = (x: number, y: number, delay = 0): Motion => ({ x: [0, x, 0], y: [0, y, 0], time: 0.5, delay });
const write = (delay = 0, time = 0.35): Motion => ({ draw: [0, 1], opacity: [0, 1], time, delay });
const push = (x: number, y: number): Motion => ({ x, y, spring: [250, 15] });
const pop = (delay = 0): Motion => ({ scale: [1, 0.82, 1.12, 1], time: 0.6, delay });

/**
 * ice-own: рисунков, которых нет в наборе. Контур берётся у самой иконки lucide, здесь только движение — поэтому подмена незаметна
 * и второй копии рисунка нет. Появится такой рисунок в наборе — строку отсюда перенести в NAMES.
 */
export const MOVES: Record<string, Moves> = {
  ArrowRightLeft: [
    [[0, 1], nudge(2, 0)],
    [[2, 3], nudge(-2, 0)],
  ],
  ChevronDown: [[[0], nudge(0, 3)]],
  Clover: [[[0, 1, 2], { rotate: [0, 24, -14, 6, 0], time: 0.9 }]],
  Code: [
    [[0], push(1.5, 0)],
    [[1], push(-1.5, 0)],
  ],
  Expand: [
    [[0, 2], push(1.2, 1.2)],
    [[1, 3], push(1.2, -1.2)],
    [[4, 5], push(-1.2, 1.2)],
    [[6, 7], push(-1.2, -1.2)],
  ],
  File: [[[0, 1], pop()]],
  Footprints: [
    [[0, 3], nudge(0, -2.5)],
    [[1, 2], nudge(0, -2.5, 0.2)],
  ],
  GitCompareArrows: [
    [[1], write()],
    [[4], write(0.12)],
  ],
  GraduationCap: [
    [[0, 2], { y: [0, -2.4, 0], time: 0.5 }],
    [[1], { y: [0, -2.4, 0, 0, 0], rotate: [0, 0, 16, -9, 0], origin: 'top center', time: 0.95 }],
  ],
  ListFilter: [
    [[0], { scale: ['1 1', '.72 1', '1 1'], time: 0.45 }],
    [[1], { scale: ['1 1', '.72 1', '1 1'], time: 0.45, delay: 0.07 }],
    [[2], { scale: ['1 1', '.5 1', '1 1'], time: 0.45, delay: 0.14 }],
  ],
  PanelLeft: [[[1], nudge(2.5, 0)]],
  PencilLine: [
    [[1, 2], { rotate: [0, -10, 6, 0], x: [0, -1, 1, 0], time: 0.6 }],
    [[0], write(0.1, 0.5)],
  ],
  // Коромысло качается вокруг середины, а чаши только поднимаются и опускаются: они висят
  Scale: [
    [[2], { rotate: [0, -9, 7, -3, 0], time: 1.1 }],
    [[3], { y: [0, 1.3, -1, 0.4, 0], time: 1.1 }],
    [[1], { y: [0, -1.3, 1, -0.4, 0], time: 1.1 }],
  ],
  // У набора под именем settings другой рисунок, и подмена была бы заметна
  Settings: [[[0], { rotate: 60, spring: [90, 12] }]],
  Shrink: [
    [[0], push(-1, -1)],
    [[1], push(1, -1)],
    [[2], push(-1, 1)],
    [[3], push(1, 1)],
  ],
  Sigma: [[[0], write(0, 0.6)]],
  SlidersHorizontal: [
    [[2], nudge(-3, 0)],
    [[3], nudge(-3, 0, 0.12)],
    [[7], nudge(3, 0, 0.06)],
  ],
  Spline: [[[2], write(0, 0.5)]],
};

/** Иконка lucide → рисунок набора. Здесь те, чьи контуры совпадают, и проигрыватель: у набора «играть» перетекает в «паузу» */
export const NAMES: Record<string, string> = {
  AArrowDown: 'text-smaller',
  AArrowUp: 'text-larger',
  ALargeSmall: 'text-size',
  Archive: 'archive',
  ArrowDown: 'arrow-down',
  ArrowDownUp: 'arrow-down-up',
  ArrowLeft: 'arrow-left',
  ArrowLeftRight: 'arrow-left-right',
  ArrowRight: 'arrow',
  ArrowUp: 'arrow-up',
  Ban: 'ban',
  Bell: 'bell',
  BookOpen: 'book',
  Bookmark: 'bookmark',
  BookmarkCheck: 'bookmark-check',
  Calculator: 'calculator',
  Calendar: 'calendar',
  CalendarDays: 'calendar-days',
  CalendarHeart: 'calendar-heart',
  CalendarPlus: 'calendar-plus',
  CalendarRange: 'calendar-range',
  Check: 'check',
  ChevronFirst: 'chevron-first',
  ChevronLast: 'chevron-last',
  ChevronLeft: 'chevron-left',
  ChevronRight: 'chevron-right',
  ChevronUp: 'chevron-up',
  Circle: 'circle',
  CircleCheck: 'circle-check',
  CircleDot: 'circle-dot',
  CircleUser: 'circle-user',
  ClipboardList: 'clipboard-list',
  Clock: 'clock',
  CloudDownload: 'cloud-download',
  Copy: 'copy',
  Dices: 'dice',
  Download: 'download',
  Ellipsis: 'ellipsis',
  ExternalLink: 'external',
  Eye: 'eye',
  EyeOff: 'eye-off',
  FileDown: 'file-down',
  FileText: 'file',
  FileType: 'file-type',
  Flame: 'flame',
  FlaskConical: 'flask',
  Folder: 'folder',
  FolderOpen: 'folder-open',
  Gamepad2: 'gamepad',
  Gift: 'gift',
  GitBranch: 'branch',
  Globe: 'globe',
  HardDrive: 'disk',
  Highlighter: 'highlighter',
  History: 'history',
  House: 'home',
  Image: 'image',
  Import: 'import',
  Inbox: 'inbox',
  Keyboard: 'keyboard',
  Layers: 'layers',
  LayoutGrid: 'grid',
  Lightbulb: 'lightbulb',
  Link: 'link',
  Link2: 'link-horizontal',
  List: 'list',
  ListChecks: 'list-checks',
  Lock: 'lock',
  LogOut: 'logout',
  Mail: 'mail',
  MapPin: 'place',
  Maximize: 'expand',
  Maximize2: 'maximize',
  MessageSquareQuote: 'quote',
  Mic: 'mic',
  Minus: 'minus',
  Monitor: 'monitor',
  Moon: 'moon',
  MousePointer2: 'cursor',
  NotebookPen: 'notebook',
  NotebookText: 'note',
  Palette: 'palette',
  PanelLeftClose: 'sidebar',
  PanelLeftOpen: 'sidebar-open',
  Pause: 'pause',
  Pencil: 'edit',
  Pipette: 'pipette',
  Play: 'play',
  Plus: 'plus',
  Presentation: 'presentation',
  Printer: 'printer',
  Radio: 'radio',
  Redo2: 'redo',
  RefreshCw: 'refresh',
  Repeat2: 'repost',
  Replace: 'replace',
  RotateCcw: 'reset',
  RotateCw: 'rotate-cw',
  Save: 'save',
  Search: 'search',
  SearchX: 'search-x',
  Send: 'send',
  Shapes: 'shapes',
  Share2: 'share',
  Shuffle: 'shuffle',
  SkipBack: 'prev',
  SkipForward: 'next',
  Sparkles: 'sparkles',
  SquareCheck: 'task',
  SquarePlus: 'square-plus',
  Star: 'star',
  Sun: 'sun',
  Table2: 'table',
  Trash: 'trash',
  Trash2: 'trash',
  TriangleAlert: 'alert',
  Trophy: 'trophy',
  Type: 'text',
  Undo2: 'undo',
  Upload: 'upload',
  User: 'user',
  Users: 'users',
  Volume2: 'volume',
  VolumeX: 'mute',
  Workflow: 'workflow',
  X: 'x',
};

type Node = [tag: string, attrs: Record<string, string>];
/** Контур иконки: lucide держит его внутри компонента и отдаёт свойством icon тому, кто рисует */
export const nodesOf = (from: LucideIcon) =>
  (from as unknown as { render: (props: object, ref: null) => { props: { icon: { node: Node[] } } } }).render({}, null).props.icon.node;

/** Имя рисунка для набора. Своё движение дописывается в его список при первой встрече; нет ни там, ни там — иконка стоит */
export function nameOf(from: LucideIcon): string | undefined {
  const own = from.displayName ?? '';
  const name = `site-${own}`;
  if (NAMES[own] || name in icons) return NAMES[own] ?? name;
  const moves = MOVES[own];
  if (!moves) return undefined;
  const lines = nodesOf(from).map(([tag, attrs], index) => {
    const part = moves.findIndex(([parts]) => parts.length === 1 && parts[0] === index);
    const set = Object.entries(attrs).map(([key, value]) => (key === 'key' ? '' : ` ${key}="${value}"`));
    return `<${tag}${set.join('')}${part < 0 ? '' : ` data-m="${part}"`}/>`;
  });
  const moved = new Set(moves.filter(([parts]) => parts.length > 1).flatMap(([parts]) => parts));
  const groups = moves.map(([parts], part) => (parts.length > 1 ? `<g data-m="${part}">${parts.map((index) => lines[index]).join('')}</g>` : ''));
  icons[name] = [
    lines.filter((_, index) => !moved.has(index)).join('') + groups.join(''),
    Object.fromEntries(moves.map(([, motion], part) => [part, motion])),
  ];
  return name;
}

/** Разметка рисунка без обёртки: её <i> рисует React */
export function draw(name: string) {
  const box = document.createElement('div');
  box.innerHTML = icon(name);
  return box.firstElementChild!.innerHTML;
}

export const mountLive = mountIcons;

/** Сыграть один раз без курсора. Сдвиг, который ждёт ухода курсора, возвращаем сами — как набор после касания пальцем */
export function playOnce(el: Element) {
  playIcon(el);
  const timer = setTimeout(() => restIcon(el), 450);
  return () => clearTimeout(timer);
}
