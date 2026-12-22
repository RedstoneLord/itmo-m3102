import { icon, icons, mountIcons } from '../../ice/icons.js';

/**
 * Живые иконки набора Ice для сайта. Грузятся отдельно, когда страница уже показана (LiveIcon.tsx).
 * Рисунки набора и lucide — одни и те же контуры, поэтому подмена незаметна: иконка просто начинает двигаться.
 */

/** ice-own: шестерёнка сайта — lucide; у набора под именем settings другой рисунок, и подмена была бы заметна */
const OWN: Record<string, [string, Record<string, object>]> = {
  'site-settings': [
    '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" data-m="gear"/><circle cx="12" cy="12" r="3"/>',
    { gear: { rotate: 60, spring: [90, 12] } },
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
  BookOpen: 'book',
  Bookmark: 'bookmark',
  Calendar: 'calendar',
  CalendarDays: 'calendar-days',
  ChevronLeft: 'chevron-left',
  ChevronRight: 'chevron-right',
  CircleCheck: 'circle-check',
  Clock: 'clock',
  Copy: 'copy',
  Dices: 'dice',
  Download: 'download',
  Ellipsis: 'ellipsis',
  ExternalLink: 'external',
  Eye: 'eye',
  FileText: 'file',
  FlaskConical: 'flask',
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
  Link2: 'link-horizontal',
  Lock: 'lock',
  LogOut: 'logout',
  Mic: 'mic',
  Minus: 'minus',
  Monitor: 'monitor',
  Moon: 'moon',
  NotebookPen: 'notebook',
  NotebookText: 'note',
  Palette: 'palette',
  PanelLeftClose: 'sidebar',
  PanelLeftOpen: 'sidebar-open',
  Pencil: 'edit',
  Plus: 'plus',
  Printer: 'printer',
  Redo2: 'redo',
  RefreshCw: 'refresh',
  Repeat2: 'repost',
  RotateCcw: 'reset',
  Save: 'save',
  Search: 'search',
  Send: 'send',
  Settings: 'site-settings',
  Shapes: 'shapes',
  Share2: 'share',
  Shuffle: 'shuffle',
  Sparkles: 'sparkles',
  SquareCheck: 'task',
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

export const mountLive = mountIcons;
