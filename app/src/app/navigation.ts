import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock,
  Dices,
  Ellipsis,
  FolderOpen,
  Gamepad2,
  House,
  Image,
  NotebookPen,
  Palette,
  Repeat2,
  Scale,
  Settings,
  Shapes,
  SquareCheck,
  Trophy,
  Users,
} from 'lucide-react';

/** Раздел приложения: страница со своим адресом и пунктом в меню. */
export interface Section {
  label: string;
  /** Для нижней панели телефона: там на подпись ~70 px, и «Учебный план» обрезался */
  short?: string;
  path: string;
  icon: LucideIcon;
}

/** Календарь — режим «Месяц» расписания: старый адрес /calendar перенаправляет сюда. */
export const SCHEDULE_MONTH_PATH = '/schedule?view=month';

/**
 * Единый список разделов. Меню на компьютере и телефоне строятся из него.
 * homework — вкладка страницы «Дедлайны», в меню своего пункта нет: адрес с параметром нужен ссылкам и поиску.
 */
export const SECTIONS = {
  today: { label: 'Главная', path: '/today', icon: House },
  schedule: { label: 'Расписание', path: '/schedule', icon: CalendarDays },
  tasks: { label: 'Учебный план', short: 'План', path: '/tasks', icon: SquareCheck },
  homework: { label: 'Домашнее задание', short: 'Домашка', path: '/deadlines?tab=homework', icon: ClipboardList },
  deadlines: { label: 'Дедлайны', path: '/deadlines', icon: Clock },
  subjects: { label: 'Предметы', path: '/subjects', icon: BookOpen },
  review: { label: 'Повторение', path: '/review', icon: Repeat2 },
  materials: { label: 'Материалы', path: '/materials', icon: FolderOpen },
  notes: { label: 'Заметки', path: '/notes', icon: NotebookPen },
  students: { label: 'Студенты', path: '/students', icon: Users },
  rating: { label: 'Рейтинг', path: '/rating', icon: Trophy },
  memes: { label: 'Мемы', path: '/memes', icon: Image },
  diagrams: { label: 'Диаграммы', short: 'Схемы', path: '/diagrams', icon: Shapes },
  game: { label: 'Ёжик-кувырок', short: 'Ёжик', path: '/game', icon: Gamepad2 },
  balance: { label: 'Равновесие', path: '/balance', icon: Scale },
  mahjong: { label: 'Маджонг', path: '/mahjong', icon: Shapes },
  casino: { label: 'Казино', path: '/casino', icon: Dices },
  settings: { label: 'Настройки', path: '/settings', icon: Settings },
  more: { label: 'Ещё', path: '/more', icon: Ellipsis },
  // Служебная страница со всеми компонентами. В меню её нет — открывается из меню пользователя.
  design: { label: 'Дизайн-система', short: 'Дизайн', path: '/design', icon: Palette },
} satisfies Record<string, Section>;

/** Боковое меню: основная группа. */
export const SIDEBAR_PRIMARY: Section[] = [
  SECTIONS.today,
  SECTIONS.schedule,
  SECTIONS.materials,
  SECTIONS.deadlines,
  SECTIONS.tasks,
  SECTIONS.subjects,
  SECTIONS.review,
  SECTIONS.notes,
];

/** Боковое меню: «Группа» и «Игры» — под своими заголовками. */
export const SIDEBAR_GROUP: Section[] = [SECTIONS.students, SECTIONS.rating, SECTIONS.diagrams, SECTIONS.memes];
export const SIDEBAR_GAMES: Section[] = [SECTIONS.game, SECTIONS.balance, SECTIONS.mahjong, SECTIONS.casino];
export const SIDEBAR_SECONDARY: Section[] = [...SIDEBAR_GROUP, ...SIDEBAR_GAMES];

/** Нижняя панель на телефоне (плюс кнопка «Ещё»). */
export const MOBILE_TABS: Section[] = [SECTIONS.today, SECTIONS.schedule, SECTIONS.materials, SECTIONS.deadlines];

/** Страница «Ещё»: всё, что не поместилось в нижнюю панель, — теми же группами, что в боковом меню */
export const MORE_GROUPS: { title: string; sections: Section[] }[] = [
  { title: 'Учёба', sections: [SECTIONS.tasks, SECTIONS.subjects, SECTIONS.review, SECTIONS.notes] },
  { title: 'Группа', sections: SIDEBAR_GROUP },
  { title: 'Игры', sections: SIDEBAR_GAMES },
];
export const MORE_PAGE_SECTIONS: Section[] = [...MORE_GROUPS.flatMap((group) => group.sections), SECTIONS.settings];

const ALL_SECTIONS: Section[] = Object.values(SECTIONS);

/** Страницы казино группы: хаб, слоты, блэкджек, рулетка, коллекция */
const CASINO_PATHS = /^\/(casino|slots|blackjack|roulette|collection)(\/|$)/;

/** Раздел, к которому относится адрес страницы: "/tasks" → Задачи */
export function findSection(pathname: string): Section | undefined {
  // Файлы группы и ссылки — части «Материалов» (вкладки), отдельных разделов у них нет
  if (pathname.startsWith('/files') || pathname.startsWith('/links')) return SECTIONS.materials;
  // Игры казино — страницы одного раздела: подсвечивается «Казино», а не пусто
  if (CASINO_PATHS.test(pathname)) return SECTIONS.casino;
  // Карточки — режим повторения: подсвечивается «Повторение»
  if (pathname.startsWith('/cards')) return SECTIONS.review;
  return ALL_SECTIONS.find((section) => pathname.startsWith(section.path));
}
