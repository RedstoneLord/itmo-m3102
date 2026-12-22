import { NavLink } from 'react-router';
import type { Section } from '../../app/navigation';
import styles from './NavItem.module.css';

interface NavItemProps {
  section: Section;
  /** Тихая точка у названия: в разделе есть новое */
  dot?: boolean;
}

/** Пункт бокового меню. Вид — .ice-nav набора, открытый раздел отмечен aria-current (его ставит NavLink). */
export function NavItem({ section, dot }: NavItemProps) {
  const Icon = section.icon;

  return (
    <NavLink to={section.path}>
      <Icon size={16} strokeWidth={1.75} aria-hidden />
      <span className={styles.label}>{section.label}</span>
      {dot && <span className={styles.dot} role="img" aria-label="есть новое" />}
    </NavLink>
  );
}
