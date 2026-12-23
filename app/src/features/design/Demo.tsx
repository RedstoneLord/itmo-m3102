import type { ReactNode } from 'react';
import styles from './Demo.module.css';

interface DemoProps {
  label: string;
  children: ReactNode;
}

/** Строка на странице компонентов: подпись слева, примеры справа. Всё после « · » — пояснение, оно тише названия */
export function Demo({ label, children }: DemoProps) {
  const [name, ...note] = label.split(' · ');
  return (
    <div className={styles.demo}>
      <p className={styles.label}>
        <strong>{name}</strong>
        {note.length > 0 && <span>{note.join(' · ')}</span>}
      </p>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
