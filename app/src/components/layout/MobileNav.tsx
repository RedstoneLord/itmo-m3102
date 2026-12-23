import { useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { findSection, MOBILE_TABS, SECTIONS, type Section } from '../../app/navigation';
import { cn } from '../../lib/cn';
import { useIceHighlight } from '../ice/useIceHighlight';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './MobileNav.module.css';

const TABS: Section[] = [...MOBILE_TABS, SECTIONS.more];
const CURRENT = { items: 'a', selected: '[aria-current]' };

/**
 * Нижняя панель вкладок на телефоне.
 * Вкладка подсвечивается и на вложенных адресах (конспект, файлы группы — «Материалы»; вкладка ДЗ — «Дедлайны»).
 * Если открыт раздел, которого нет среди вкладок (главная, предметы…), подсвечивается «Ещё» — но с иконкой
 * и названием этого раздела: внизу видно, где ты, а не просто «Ещё». Нажатие по-прежнему открывает «Ещё».
 */
export function MobileNav() {
  const ref = useRef<HTMLElement>(null);
  useIceHighlight(ref, CURRENT);
  const { pathname } = useLocation();
  const section = findSection(pathname);
  const activeTab = MOBILE_TABS.find((tab) => tab === section) ?? SECTIONS.more;
  const current = activeTab === SECTIONS.more && section !== SECTIONS.more ? section : undefined;

  return (
    <nav ref={ref} className={cn('ice-nav', styles.bar)} aria-label="Основное меню">
      {TABS.map((tab) => {
        const isActive = tab === activeTab;
        const shown = isActive && tab === SECTIONS.more && current ? current : tab;

        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={styles.tab}
            aria-current={isActive ? 'page' : undefined}
            aria-label={shown === tab ? undefined : `${tab.label} — сейчас: ${shown.label}`}
          >
            <LiveIcon icon={shown.icon} size={20} />
            <span className={styles.text}>{shown.short ?? shown.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
