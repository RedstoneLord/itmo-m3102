import { icon, icons, mountIcons, playIcon, restIcon } from '../../ice/icons.js';

/**
 * Живые иконки набора Ice для сайта. Грузятся отдельно, когда страница уже показана (LiveIcon.tsx).
 * Рисунки набора и lucide — одни и те же контуры, поэтому подмена незаметна: иконка просто начинает двигаться.
 */

/** ice-own: иконки, которых в наборе нет. Контуры — lucide (как на сайте), движение — как у соседей из icon-set.js */
const holes = '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/>';
const dot = (x: number, y: number, name: string) => `<path d="M${x} ${y}h.01" data-m="${name}"/>`;
const blink = (delay: number) => ({ opacity: [1, 0.1, 1], time: 0.4, delay });

const OWN: Record<string, [string, Record<string, object>]> = {
  'site-calendar': [
    `<path d="M8 2v3" data-m="a"/><path d="M16 2v3" data-m="b"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>${dot(8, 13, 'd1')}${dot(12, 13, 'd2')}${dot(16, 13, 'd3')}${dot(8, 17, 'd4')}${dot(12, 17, 'd5')}${dot(16, 17, 'd6')}`,
    {
      a: { y: [0, -1.6, 0], time: 0.4 },
      b: { y: [0, -1.6, 0], time: 0.4, delay: 0.12 },
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`d${n}`, blink(n * 0.07)])),
    },
  ],
  'site-task': [
    '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12 10.5 14.5 16 9" data-m="mark"/>',
    { mark: { draw: [0, 1], opacity: [0, 1], time: 0.5 } },
  ],
  'site-book': [
    '<g data-m="group"><path d="M12 5v16"/><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"/></g>',
    { group: { scale: ['1 1', '.8 1.06', '1.05 .98', '1 1'], time: 0.6 } },
  ],
  'site-repeat': [
    '<g data-m="group"><path d="m2 9 3-3 3 3"/><path d="M13 18H7a2 2 0 0 1-2-2V6"/><path d="m22 15-3 3-3-3"/><path d="M11 6h6a2 2 0 0 1 2 2v10"/></g>',
    { group: { rotate: 180, spring: [90, 13] } },
  ],
  'site-notebook': [
    `<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/>${holes}<path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" data-m="pen"/>`,
    { pen: { x: [0, -1.2, 1.4, 0], y: [0, 1.2, -0.8, 0], rotate: [0, -6, 4, 0], origin: 'bottom left', time: 0.8 } },
  ],
  'site-note': [
    `${holes}<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9.5 8h5" data-m="a"/><path d="M9.5 12H16" data-m="b"/><path d="M9.5 16H14" data-m="c"/>`,
    { a: { draw: [0, 1], time: 0.4 }, b: { draw: [0, 1], time: 0.4, delay: 0.12 }, c: { draw: [0, 1], time: 0.4, delay: 0.24 } },
  ],
  'site-shapes': [
    '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" data-m="a"/><rect x="3" y="14" width="7" height="7" rx="1" data-m="b"/><circle cx="17.5" cy="17.5" r="3.5" data-m="c"/>',
    {
      a: { y: [0, -1.6, 0.6, 0], time: 0.6 },
      b: { rotate: [0, 90], time: 0.5, ease: 'cubic-bezier(.22, 1, .36, 1)' },
      c: { scale: [1, 0.78, 1.1, 1], time: 0.6, delay: 0.1 },
    },
  ],
  'site-dice': [
    '<g data-m="a"><rect width="12" height="12" x="2" y="10" rx="2"/><path d="M6 18h.01"/><path d="M10 14h.01"/></g><g data-m="b"><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"/><path d="M15 6h.01"/><path d="M18 9h.01"/></g>',
    { a: { rotate: [0, -12, 6, 0], y: [0, -1, 0.4, 0], time: 0.7 }, b: { rotate: [0, 14, -7, 0], y: [0, -1.4, 0.4, 0], time: 0.7, delay: 0.08 } },
  ],
  'site-flask': [
    '<g data-m="group"><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094" data-m="liquid"/><path d="M8.5 2h7"/></g>',
    { group: { rotate: [0, -12, 9, -4, 0], origin: 'top center', time: 0.9 }, liquid: { rotate: [0, 12, -9, 4, 0], time: 0.9 } },
  ],
  'site-settings': [
    '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" data-m="gear"/><circle cx="12" cy="12" r="3"/>',
    { gear: { rotate: 60, spring: [90, 12] } },
  ],
  'site-reset': [
    '<g data-m="group"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></g>',
    { group: { rotate: -45, spring: [180, 15] } },
  ],
  'site-link': [
    '<path d="M9 17H7A5 5 0 0 1 7 7h2" data-m="a"/><path d="M15 7h2a5 5 0 1 1 0 10h-2" data-m="b"/><path d="M8 12h8"/>',
    { a: { x: [0, 1.4, -0.6, 0], time: 0.5 }, b: { x: [0, -1.4, 0.6, 0], time: 0.5 } },
  ],
};
Object.assign(icons, OWN);

/** Иконка lucide → рисунок набора. Здесь только те, чьи контуры совпадают: остальные остаются неподвижными */
export const NAMES: Record<string, string> = {
  Archive: 'archive',
  ArrowDown: 'arrow-down',
  ArrowLeft: 'arrow-left',
  ArrowRight: 'arrow',
  ArrowUp: 'arrow-up',
  Bell: 'bell',
  BookOpen: 'site-book',
  Bookmark: 'bookmark',
  Calendar: 'calendar',
  CalendarDays: 'site-calendar',
  ChevronLeft: 'chevron-left',
  ChevronRight: 'chevron-right',
  CircleCheck: 'circle-check',
  Clock: 'clock',
  Copy: 'copy',
  Dices: 'site-dice',
  Download: 'download',
  Ellipsis: 'ellipsis',
  ExternalLink: 'external',
  Eye: 'eye',
  FileText: 'file',
  FlaskConical: 'site-flask',
  Folder: 'folder',
  FolderOpen: 'folder-open',
  Gamepad2: 'gamepad',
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
  Link2: 'site-link',
  Lock: 'lock',
  LogOut: 'logout',
  Mic: 'mic',
  Minus: 'minus',
  Monitor: 'monitor',
  Moon: 'moon',
  NotebookPen: 'site-notebook',
  NotebookText: 'site-note',
  Palette: 'palette',
  PanelLeftClose: 'sidebar',
  PanelLeftOpen: 'sidebar-open',
  Pencil: 'edit',
  Plus: 'plus',
  Printer: 'printer',
  Redo2: 'redo',
  RefreshCw: 'refresh',
  Repeat2: 'site-repeat',
  RotateCcw: 'site-reset',
  Save: 'save',
  Search: 'search',
  Send: 'send',
  Settings: 'site-settings',
  Shapes: 'site-shapes',
  Share2: 'share',
  Shuffle: 'shuffle',
  Sparkles: 'sparkles',
  SquareCheck: 'site-task',
  Star: 'star',
  Sun: 'sun',
  Trash: 'trash',
  Trash2: 'trash',
  TriangleAlert: 'alert',
  Trophy: 'trophy',
  Undo2: 'undo',
  Upload: 'upload',
  User: 'user',
  Users: 'users',
  X: 'x',
};

export const nameOf = (displayName: string | undefined) => (displayName ? NAMES[displayName] : undefined);

/** Разметка рисунка без обёртки: её <i> рисует React */
export function draw(name: string) {
  const box = document.createElement('div');
  box.innerHTML = icon(name);
  return box.firstElementChild!.innerHTML;
}

export function mountLive(root: HTMLElement) {
  mountIcons(root);
  // Плитка нажимается вся, а иконка стоит на обложке, вне ссылки: набор двигает только то, что внутри самой кнопки
  const over = (event: PointerEvent, run: (el: Element) => void) => {
    const tile = event.target instanceof Element ? event.target.closest('.ice-tile') : null;
    if (!tile || event.pointerType === 'touch' || (event.relatedTarget instanceof Node && tile.contains(event.relatedTarget))) return;
    for (const el of tile.querySelectorAll('.ice-cover [data-ice-icon]')) run(el);
  };
  root.addEventListener('pointerover', (event) => over(event, (el) => playIcon(el)), { passive: true });
  root.addEventListener('pointerout', (event) => over(event, (el) => restIcon(el)), { passive: true });
}
