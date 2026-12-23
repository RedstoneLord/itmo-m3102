import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { Section } from '../../components/ui/Section';
import { Switch } from '../../components/ui/Switch';
import styles from './SettingsRow.module.css';

interface SettingsRowProps {
  label: string;
  description?: ReactNode;
  /** id поля справа — тогда клик по названию ставит в него курсор */
  htmlFor?: string;
  /** Строка сейчас не действует (например, пару акцентов ведёт динамическая тема): тускнеет, не нажимается, под описанием — пояснение */
  lockedNote?: string;
  /** Элемент управления — под названием, во всю ширину */
  wide?: boolean;
  children?: ReactNode;
}

/** Лист настроек: заголовок, под ним строки SettingsRow и SettingsSwitch с линиями между ними */
export function SettingsGroup({ title, meta, children }: { title: string; meta?: ReactNode; children: ReactNode }) {
  return (
    <Section title={title} meta={meta} className={styles.group}>
      {children}
    </Section>
  );
}

/** Строка настроек: название и пояснение слева, элемент управления справа; на телефоне — под ними во всю ширину */
export function SettingsRow({ label, description, htmlFor, lockedNote, wide, children }: SettingsRowProps) {
  return (
    <div className={cn('ice-setting', styles.row, wide && styles.wide, lockedNote && styles.locked)}>
      <span>
        {htmlFor ? (
          <label htmlFor={htmlFor}>
            <strong>{label}</strong>
          </label>
        ) : (
          <strong>{label}</strong>
        )}
        {description && <small>{description}</small>}
        {lockedNote && <small className={styles.lockedNote}>{lockedNote}</small>}
      </span>
      {children && (
        <div className={styles.control} inert={lockedNote ? true : undefined}>
          {children}
        </div>
      )}
    </div>
  );
}

/** Строка с переключателем: нажимается целиком */
export function SettingsSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={cn('ice-setting', styles.row, styles.switch)}>
      <span>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
      <Switch checked={checked} onChange={onChange} />
    </label>
  );
}
