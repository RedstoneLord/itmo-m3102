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
const blink = (delay = 0): Motion => ({ opacity: [1, 0.2, 1], time: 0.6, delay });
const pop = (delay = 0): Motion => ({ scale: [1, 0.82, 1.12, 1], time: 0.6, delay });

/**
 * ice-own: рисунков, которых нет в наборе. Контур берётся у самой иконки lucide, здесь только движение — поэтому подмена незаметна
 * и второй копии рисунка нет. Появится такой рисунок в наборе — строку отсюда перенести в NAMES.
 */
export const MOVES: Record<string, Moves> = {
  AArrowDown: [[[0, 1], nudge(0, 2)]],
  AArrowUp: [[[0, 1], nudge(0, -2)]],
  ALargeSmall: [
    [[0, 1], { scale: [1, 1.18, 1], origin: 'bottom center', time: 0.5 }],
    [[2, 3], { scale: [1, 0.84, 1], origin: 'bottom center', time: 0.5 }],
  ],
  ArrowDownUp: [
    [[0, 1], nudge(0, 2)],
    [[2, 3], nudge(0, -2)],
  ],
  ArrowLeftRight: [
    [[0, 1], nudge(-2, 0)],
    [[2, 3], nudge(2, 0)],
  ],
  ArrowRightLeft: [
    [[0, 1], nudge(2, 0)],
    [[2, 3], nudge(-2, 0)],
  ],
  Ban: [[[1], write()]],
  BookmarkCheck: [[[1], write()]],
  Calculator: [
    [[1], write()],
    [[3, 4, 5], blink(0.1)],
    [[6, 7], blink(0.2)],
    [[8, 9], blink(0.3)],
  ],
  CalendarHeart: [[[1], { scale: [1, 1.28, 0.94, 1.12, 1], time: 0.8 }]],
  CalendarPlus: [[[0, 2], { rotate: [0, 180], time: 0.5 }]],
  CalendarRange: [
    [[4], write()],
    [[5], write(0.15)],
  ],
  ChevronDown: [[[0], nudge(0, 3)]],
  ChevronFirst: [[[0], nudge(-2.5, 0)]],
  ChevronLast: [[[0], nudge(2.5, 0)]],
  Circle: [[[0], pop()]],
  CircleDot: [[[0], { scale: [1, 2.2, 1], time: 0.5 }]],
  CircleUser: [
    [[1], nudge(0, -1.2)],
    [[2], { scale: ['1 1', '1 .84', '1 1'], origin: 'bottom center', time: 0.5 }],
  ],
  ClipboardList: [
    [[2], write()],
    [[3], write(0.15)],
  ],
  CloudDownload: [[[0, 1], nudge(0, 2)]],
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
  FileDown: [[[2, 3], nudge(0, 2)]],
  FileType: [
    [[4], write()],
    [[3], write(0.12)],
  ],
  Flame: [[[0], { scale: ['1 1', '.9 1.1', '1.08 .93', '.97 1.04', '1 1'], origin: 'bottom center', time: 0.8 }]],
  Footprints: [
    [[0, 3], nudge(0, -2.5)],
    [[1, 2], nudge(0, -2.5, 0.2)],
  ],
  Gift: [[[2, 3], { y: [0, -3, 0], rotate: [0, -8, 0], origin: 'bottom right', time: 0.6 }]],
  GitCompareArrows: [
    [[1], write()],
    [[4], write(0.12)],
  ],
  GraduationCap: [
    [[0, 2], { y: [0, -2.4, 0], time: 0.5 }],
    [[1], { y: [0, -2.4, 0, 0, 0], rotate: [0, 0, 16, -9, 0], origin: 'top center', time: 0.95 }],
  ],
  Highlighter: [[[0, 1], { x: [0, -2, 1.5, 0], rotate: [0, -7, 5, 0], time: 0.6 }]],
  Import: [[[0, 1], nudge(0, 2.5)]],
  Lightbulb: [[[0, 1, 2], { rotate: [0, -11, 9, -4, 0], origin: 'bottom center', time: 0.8 }]],
  List: [
    [[3], write()],
    [[4], write(0.1)],
    [[5], write(0.2)],
  ],
  ListChecks: [
    [[4], write()],
    [[3], write(0.18)],
  ],
  ListFilter: [
    [[0], { scale: ['1 1', '.72 1', '1 1'], time: 0.45 }],
    [[1], { scale: ['1 1', '.72 1', '1 1'], time: 0.45, delay: 0.07 }],
    [[2], { scale: ['1 1', '.5 1', '1 1'], time: 0.45, delay: 0.14 }],
  ],
  Maximize2: [
    [[0, 1], push(1.5, -1.5)],
    [[2, 3], push(-1.5, 1.5)],
  ],
  MessageSquareQuote: [
    [[2], nudge(0, -2)],
    [[0], nudge(0, -2, 0.12)],
  ],
  MousePointer2: [[[0], { x: [0, -2, 0], y: [0, -2, 0], scale: [1, 0.9, 1], time: 0.45 }]],
  PanelLeft: [[[1], nudge(2.5, 0)]],
  PencilLine: [
    [[1, 2], { rotate: [0, -10, 6, 0], x: [0, -1, 1, 0], time: 0.6 }],
    [[0], write(0.1, 0.5)],
  ],
  Pipette: [[[0, 1, 2], nudge(-1.8, 1.8)]],
  Presentation: [[[2], { scale: ['1 1', '1 .6', '1 1'], origin: 'top center', time: 0.5 }]],
  Radio: [
    [[0, 3], { opacity: [1, 0.15, 1], time: 0.9, loop: true }],
    [[1, 2], { opacity: [1, 0.15, 1], time: 0.9, delay: 0.18, loop: true }],
  ],
  Replace: [
    [[4], nudge(0, 1.6)],
    [[6], pop(0.12)],
  ],
  RotateCw: [[[0, 1], { rotate: [0, 360], time: 0.7 }]],
  // Коромысло качается вокруг середины, а чаши только поднимаются и опускаются: они висят
  Scale: [
    [[2], { rotate: [0, -9, 7, -3, 0], time: 1.1 }],
    [[3], { y: [0, 1.3, -1, 0.4, 0], time: 1.1 }],
    [[1], { y: [0, -1.3, 1, -0.4, 0], time: 1.1 }],
  ],
  SearchX: [
    [[0], write()],
    [[1], write(0.12)],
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
  SquarePlus: [[[1, 2], { rotate: [0, 180], time: 0.5 }]],
  Type: [[[0, 1, 2], { scale: ['1 1', '1.05 .84', '1 1'], origin: 'bottom center', time: 0.45 }]],
  Workflow: [
    [[1], write()],
    [[2], pop(0.2)],
  ],
};

/** Иконка lucide → рисунок набора. Здесь те, чьи контуры совпадают, и проигрыватель: у набора «играть» перетекает в «паузу» */
export const NAMES: Record<string, string> = {
  Archive: 'archive',
  ArrowDown: 'arrow-down',
  ArrowLeft: 'arrow-left',
  ArrowRight: 'arrow',
  ArrowUp: 'arrow-up',
  Bell: 'bell',
  BookOpen: 'book',
  Bookmark: 'bookmark',
  Calendar: 'calendar',
  CalendarDays: 'calendar-days',
  Check: 'check',
  ChevronLeft: 'chevron-left',
  ChevronRight: 'chevron-right',
  ChevronUp: 'chevron-up',
  CircleCheck: 'circle-check',
  Clock: 'clock',
  Copy: 'copy',
  Dices: 'dice',
  Download: 'download',
  Ellipsis: 'ellipsis',
  ExternalLink: 'external',
  Eye: 'eye',
  EyeOff: 'eye-off',
  FileText: 'file',
  FlaskConical: 'flask',
  Folder: 'folder',
  FolderOpen: 'folder-open',
  Gamepad2: 'gamepad',
  GitBranch: 'branch',
  Globe: 'globe',
  HardDrive: 'disk',
  History: 'history',
  House: 'home',
  Image: 'image',
  Inbox: 'inbox',
  Keyboard: 'keyboard',
  Layers: 'layers',
  LayoutGrid: 'grid',
  Link: 'link',
  Link2: 'link-horizontal',
  Lock: 'lock',
  LogOut: 'logout',
  Mail: 'mail',
  MapPin: 'place',
  Maximize: 'expand',
  Mic: 'mic',
  Minus: 'minus',
  Monitor: 'monitor',
  Moon: 'moon',
  NotebookPen: 'notebook',
  NotebookText: 'note',
  Palette: 'palette',
  PanelLeftClose: 'sidebar',
  PanelLeftOpen: 'sidebar-open',
  Pause: 'pause',
  Pencil: 'edit',
  Play: 'play',
  Plus: 'plus',
  Printer: 'printer',
  Redo2: 'redo',
  RefreshCw: 'refresh',
  Repeat2: 'repost',
  RotateCcw: 'reset',
  Save: 'save',
  Search: 'search',
  Send: 'send',
  Shapes: 'shapes',
  Share2: 'share',
  Shuffle: 'shuffle',
  SkipBack: 'prev',
  SkipForward: 'next',
  Sparkles: 'sparkles',
  SquareCheck: 'task',
  Star: 'star',
  Sun: 'sun',
  Table2: 'table',
  Trash: 'trash',
  Trash2: 'trash',
  TriangleAlert: 'alert',
  Trophy: 'trophy',
  Undo2: 'undo',
  Upload: 'upload',
  User: 'user',
  Users: 'users',
  Volume2: 'volume',
  VolumeX: 'mute',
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
