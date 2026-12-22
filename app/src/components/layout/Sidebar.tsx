import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { SECTIONS, SIDEBAR_GAMES, SIDEBAR_GROUP, SIDEBAR_PRIMARY, type Section } from '../../app/navigation';
import { useChangelogUnseen } from '../../features/changelog/changelogStore';
import { useSettingsStore } from '../../features/settings/settingsStore';
import { cn } from '../../lib/cn';
import { ridges } from '../../lib/landscape';
import { useIceHighlight } from '../ice/useIceHighlight';
import { IconButton } from '../ui/IconButton';
import { Tooltip } from '../ui/Tooltip';
import { Brand } from './Brand';
import { NavItem } from './NavItem';
import { AppearanceMenu } from './AppearanceMenu';
import styles from './Sidebar.module.css';

/** Плашка набора стоит под открытым разделом и переезжает к следующему */
const CURRENT = { items: 'a', selected: '[aria-current]' };

const LAND = { width: 300, height: 220, layers: 4, from: 0.3, to: 0.82, relief: 15 };
const HILLS = ridges('М3102', LAND);

const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

/**
 * Боковое меню (только на компьютере и планшете). Сворачивается целиком — кнопкой в нём, кнопкой в шапке
 * или Ctrl+B; колонка плавно сужается до 0, а меню фиксированной ширины уезжает влево вместе с ней.
 */
export function Sidebar() {
  const changelogUnseen = useChangelogUnseen();
  const navRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  useIceHighlight(navRef, CURRENT);
  useIceHighlight(footerRef, CURRENT);
  // inert и видимость кнопок ставит useSidebarAttribute без React — см. там же
  return (
    <aside id="sidebar" className={styles.sidebar}>
      <div className={cn('ice-side', styles.inner, 'glass-edge')}>
        {/* Холмы на дне панели — той же рисовки, что пейзаж главной и обложки материалов */}
        <svg className={styles.land} viewBox={`0 0 ${LAND.width} ${LAND.height}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
          {HILLS.map((path, layer) => (
            <path key={path} d={path} style={{ '--near': `${(layer / (LAND.layers - 1)) * 100}%` } as CSSProperties} />
          ))}
        </svg>
        <div className={styles.brand}>
          <Brand />
          <SidebarToggle action="close" />
        </div>

        <nav ref={navRef} className={cn('ice-nav', styles.nav)} aria-label="Основное меню">
          <NavGroup sections={SIDEBAR_PRIMARY} />
          <NavGroup title="Группа" sections={SIDEBAR_GROUP} />
          <NavGroup title="Игры" sections={SIDEBAR_GAMES} />
        </nav>

        <footer className={styles.footer}>
          <div ref={footerRef} className={cn('ice-nav', styles.footerLink)}>
            <NavItem section={SECTIONS.settings} dot={changelogUnseen} />
          </div>
          <AppearanceMenu />
        </footer>
      </div>
    </aside>
  );
}

/**
 * «Закрыть боковую панель» — в самом меню, «Открыть» — в шапке. Обе всегда в разметке, лишнюю прячет CSS по
 * <html data-sidebar> (TopBar.module.css): переключение меню не перерисовывает React.
 */
export function SidebarToggle({ action, className, side }: { action: 'open' | 'close'; className?: string; side?: 'bottom' | 'bottom-start' }) {
  const toggle = useSettingsStore((state) => state.toggleSidebar);
  const label = action === 'open' ? 'Открыть боковую панель' : 'Закрыть боковую панель';
  return (
    <span className={className}>
      <Tooltip text={label} keys={[MOD, 'B']} side={side}>
        <IconButton icon={action === 'open' ? PanelLeftOpen : PanelLeftClose} label={label} title={undefined} onClick={toggle} />
      </Tooltip>
    </span>
  );
}

/**
 * Сворачивание меню: колонка плавно меняет ширину (переход grid-template-columns в AppShell.module.css), текст
 * перетекает, как в ChatGPT. Чтобы это не тормозило на длинном конспекте:
 * - состояние — атрибутом <html data-sidebar> (и inert у меню) через подписку на стор, без React: перерисовка
 *   каркаса перерисовала бы весь конспект, а даже перерисовка меню заставляет framer-motion перемерить все
 *   анимируемые элементы страницы;
 * - на время анимации разделы конспекта ([data-lazy-layout] > *) получают content-visibility: auto с их нынешней
 *   высотой — каждый кадр браузер раскладывает только видимые, а невидимые стоят и не сдвигают прокрутку.
 *   После анимации — обычная раскладка один раз, когда уже ничего не движется;
 * - место чтения не уезжает: строка под шапкой держится на своей высоте каждый кадр (текст выше неё становится
 *   шире и короче — без этого всё под ним подтягивалось бы вверх).
 */
export function useSidebarAttribute() {
  useLayoutEffect(() => {
    let frame = 0;
    let finish = () => {};
    const apply = (collapsed: boolean, animate: boolean) => {
      finish();
      const root = document.documentElement;
      const sections = animate ? [...document.querySelectorAll<HTMLElement>('[data-lazy-layout] > *')] : [];
      // Сначала все замеры (одна раскладка), потом все записи
      const heights = sections.map((section) => {
        const first = section.firstElementChild;
        // С content-visibility поле первого ребёнка уже не «выпадает» из раздела, а входит в его высоту
        return section.offsetHeight + (first ? parseFloat(getComputedStyle(first).marginTop) || 0 : 0);
      });
      // Что держать на месте: первый блок текста, который виден под шапкой
      const barBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
      let anchor: Element | null = null;
      if (animate) {
        for (const block of document.querySelectorAll('#main :is(h1, h2, h3, h4, p, li, pre, table, blockquote, .katex-display)')) {
          if (block.getBoundingClientRect().bottom > barBottom) {
            anchor = block;
            break;
          }
        }
      }
      const anchorTop = anchor?.getBoundingClientRect().top ?? 0;
      const holdAnchor = () => {
        if (!anchor?.isConnected) return;
        const drift = anchor.getBoundingClientRect().top - anchorTop;
        if (Math.abs(drift) >= 1) scrollBy(0, drift);
      };

      sections.forEach((section, index) => {
        section.style.containIntrinsicSize = `auto ${heights[index]}px`;
        section.style.contentVisibility = 'auto';
      });
      if (collapsed) root.dataset.sidebar = 'collapsed';
      else delete root.dataset.sidebar;
      document.getElementById('sidebar')?.toggleAttribute('inert', collapsed);
      if (!animate) return;

      // Своё удержание места вместо встроенного overflow-anchor: тот выбирает строку под шапкой, а не на виду
      root.style.overflowAnchor = 'none';
      finish = () => {
        cancelAnimationFrame(frame);
        for (const section of sections) {
          section.style.contentVisibility = '';
          section.style.containIntrinsicSize = '';
        }
        // Обычная раскладка вернулась (высоты выше могли измениться) — место держим и здесь
        holdAnchor();
        root.style.overflowAnchor = '';
        finish = () => {};
      };
      const end = performance.now() + (parseFloat(getComputedStyle(root).getPropertyValue('--sidebar-duration')) || 260) + 60;
      const hold = (now: number) => {
        holdAnchor();
        if (now < end) frame = requestAnimationFrame(hold);
        else finish();
      };
      frame = requestAnimationFrame(hold);
    };
    apply(useSettingsStore.getState().sidebarCollapsed, false);
    const unsubscribe = useSettingsStore.subscribe((state, previous) => {
      if (state.sidebarCollapsed !== previous.sidebarCollapsed) apply(state.sidebarCollapsed, true);
    });
    return () => {
      unsubscribe();
      finish();
    };
  }, []);
}

/** Ctrl+B (⌘B) — свернуть или открыть меню; в полях ввода не перехватываем: там это жирный шрифт */
export function useSidebarShortcut() {
  const toggle = useSettingsStore((state) => state.toggleSidebar);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.code !== 'KeyB' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      if (target instanceof Element && target.closest('input, textarea, [contenteditable="true"]')) return;
      event.preventDefault();
      toggle();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [toggle]);
}

interface NavGroupProps {
  /** Первая группа — без названия */
  title?: string;
  sections: Section[];
}

function NavGroup({ title, sections }: NavGroupProps) {
  const id = useId();
  const list = (
    <ul className={styles.group} aria-labelledby={title && id}>
      {sections.map((section) => (
        <li key={section.path}>
          <NavItem section={section} />
        </li>
      ))}
    </ul>
  );
  if (!title) return list;
  return (
    <section>
      <h2 id={id}>{title}</h2>
      {list}
    </section>
  );
}
