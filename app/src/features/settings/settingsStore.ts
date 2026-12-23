import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localStore, storageKey } from '../../lib/storage';
import type { ThemePreference } from '../../types/models';

/**
 * Настройки интерфейса конкретного браузера — НЕ пользовательские данные, поэтому
 * не входят в резервную копию и не сбрасываются вместе с данными.
 */
interface LocalSettings {
  theme: ThemePreference;
  /** Режим редактирования: показывать ли кнопки добавления/изменения/удаления. */
  editMode: boolean;
  /** Цвет акцента: id готового (appearance.ts) или свой — «#rrggbb» */
  accent: string;
  /** Второй акцент для градиента: 'auto' — тот же цвет, повёрнутый по оттенку, или id готового цвета */
  accent2: string;
  /** Динамическая тема: сама меняет пару акцентов — при запуске, раз в 15 минут или раз в час */
  dynamicTheme: DynamicTheme;
  /** Стиль оформления: Minimalism — без фона и свечения, Aurora — холмы на фоне и подсветка, Liquid Glass — стекло с бликами */
  style: AppStyle;
  /** Вид на главной и на фоне страниц (features/today/views); 'daily' — каждый день следующий (scenery.ts) */
  scenery: Scenery | 'daily';
  /** Рисунок этого вида на фоне страниц (в стиле Aurora) */
  aurora: boolean;
  /** Свечение карточек: подсветка под курсором и светящиеся кнопки */
  glow: boolean;
  /** Анимации: все (с живым фоном и плавной прокруткой) / спокойные (фон и ёжик стоят) / минимум (без сдвигов, пружин и Lenis) / выкл (как «уменьшить движение» в системе). Заменила прежние переключатели «Живой фон» и «Плавная прокрутка» */
  motion: MotionLevel;
  /** Размер текста: масштаб корня, от него считаются все размеры шрифта в rem (отступы в px не меняются). Нет значения — «Обычный» */
  textSize?: TextSize;
  radius: RadiusPreference;
  /** PDF в тёмных тонах (кнопка в панели PDF); null — как тема сайта */
  pdfDark: boolean | null;
  /** Главная: порядок блоков и скрытые (features/today/homeLayout.ts) */
  homeOrder: string[];
  homeHidden: string[];
  /** Что открывается при заходе на сайт */
  startPage: string;
  /** Плотность интерфейса: compact — меньше отступов везде */
  density: Density;
  /** Боковое меню свёрнуто (кнопка в меню и шапке, Ctrl+B) */
  sidebarCollapsed: boolean;
  /** Первый вход уже обработан (AppShell, LazyFirstRun: «Что нового» отмечено увиденным); false — новый посетитель. Окно быстрой настройки само не открывается */
  onboarded: boolean;
  /** «Дедлайны»: строки списка (по умолчанию) или карточки */
  deadlinesView: DeadlinesView;
}

export type DeadlinesView = 'list' | 'cards';

export type DynamicTheme = 'off' | 'launch' | '15' | '60';

export type Scenery = 'hills' | 'quay' | 'roofs' | 'gulf' | 'space' | 'deep' | 'retro' | 'pixel' | 'cyber' | 'steam' | 'anime' | 'plain';

export type AppStyle = 'minimal' | 'aurora' | 'glass';

export type TextSize = 'sm' | 'md' | 'lg' | 'xl';

export type MotionLevel = 'full' | 'calm' | 'minimal' | 'off';

export type Density = 'comfortable' | 'compact';

export type RadiusPreference = 'sharp' | 'normal' | 'round';

interface SettingsStore extends LocalSettings {
  setTheme: (theme: ThemePreference) => void;
  setEditMode: (editMode: boolean) => void;
  toggleSidebar: () => void;
  setAppearance: (
    patch: Partial<
      Pick<
        LocalSettings,
        | 'accent'
        | 'accent2'
        | 'dynamicTheme'
        | 'style'
        | 'scenery'
        | 'aurora'
        | 'glow'
        | 'motion'
        | 'textSize'
        | 'radius'
        | 'pdfDark'
        | 'homeOrder'
        | 'homeHidden'
        | 'startPage'
        | 'density'
        | 'onboarded'
        | 'deadlinesView'
      >
    >,
  ) => void;
}

const DEFAULT_SETTINGS: LocalSettings = {
  theme: 'system',
  /** По умолчанию — режим просмотра, интерфейс максимально чистый */
  editMode: false,
  accent: 'lavender',
  accent2: 'dusty',
  dynamicTheme: 'off',
  style: 'aurora',
  scenery: 'hills',
  aurora: true,
  glow: true,
  motion: 'full',
  radius: 'normal',
  pdfDark: null,
  homeOrder: [],
  homeHidden: [],
  startPage: '/today',
  density: 'comfortable',
  sidebarCollapsed: false,
  onboarded: false,
  deadlinesView: 'list',
};

/** Открыть окно «Настройте сайт под себя» (кнопка в «Оформлении»; само окно не открывается — AppShell, LazyFirstRun) */
export const FIRST_RUN_EVENT = 'm3102:first-run';

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => set({ theme }),
      setEditMode: (editMode) => set({ editMode }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setAppearance: (patch) => set(patch),
    }),
    {
      name: storageKey('settings'),
      storage: localStore,
      version: 7,
      // v3: вариант «Случайно» убрали (лагал) — заменяем на «15 мин»; v4: pdfDark по умолчанию null (как тема), старое false было значением по умолчанию;
      // v5: «Календарь» стал режимом расписания, а ДЗ — вкладкой «Дедлайнов»: сохранённые стартовые страницы /calendar и /homework ведут туда;
      // v6: появился «Стиль» — у кого сияние и свечение были выключены, это Minimalism; пара «индиго + роза» была значением по умолчанию,
      // её хозяева (никто не выбирал её сам) переходят на новую по умолчанию — лаванду с пыльной розой;
      // v7: появилось окно «первого входа» — оно для новых посетителей, у кого стор уже был, его не показываем
      migrate: (stored, version) => {
        const state = stored as Omit<Partial<LocalSettings>, 'dynamicTheme'> & { dynamicTheme?: string };
        if (version < 7) state.onboarded = true;
        if (version < 6) {
          state.style = state.aurora === false && state.glow === false ? 'minimal' : 'aurora';
          if (state.accent === 'indigo' && state.accent2 === 'rose') {
            state.accent = 'lavender';
            state.accent2 = 'dusty';
          }
        }
        if (state.dynamicTheme === 'random') state.dynamicTheme = '15';
        if ((state as { pdfDark?: boolean | null }).pdfDark === false) (state as { pdfDark?: boolean | null }).pdfDark = null;
        if (state.startPage === '/calendar') state.startPage = '/schedule?view=month';
        if (state.startPage === '/homework') state.startPage = '/deadlines?tab=homework';
        return state as LocalSettings;
      },
    },
  ),
);
