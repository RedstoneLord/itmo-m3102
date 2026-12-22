import { NavLink } from 'react-router';
import type { Section } from '../../app/navigation';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './NavItem.module.css';

interface NavItemProps {
  section: Section;
  /** Тихая точка у названия: в разделе есть новое */
  dot?: boolean;
}

/** Пункт бокового меню. Вид — .ice-nav набора, открытый раздел отмечен aria-current (его ставит NavLink). */
export function NavItem({ section, dot }: NavItemProps) {
  return (
    <NavLink to={section.path}>
      <LiveIcon icon={section.icon} size={18} />
      <span className={styles.label}>{section.label}</span>
      {dot && <span className={styles.dot} role="img" aria-label="есть новое" />}
    </NavLink>
  );
}
