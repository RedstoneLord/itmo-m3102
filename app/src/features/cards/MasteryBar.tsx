import { pluralize } from '../../lib/pluralize';
import { cn } from '../../lib/cn';
import type { Mastery } from './schedule';
import styles from './Cards.module.css';

/** Полоса прогресса по карточкам: освоенные — акцентом, начатые — бледнее, новые — пусто; под ней словами. compact — в строке списка: полоса и число рядом */
export function MasteryBar({ mastery, compact = false }: { mastery: Mastery; compact?: boolean }) {
  const { total, mastered, fresh, due } = mastery;
  if (total === 0) return null;
  const started = total - fresh - mastered;
  return (
    <div className={cn(styles.mastery, compact && styles.compact)}>
      <div className={styles.bar} role="progressbar" aria-label="Освоено карточек" aria-valuemin={0} aria-valuemax={total} aria-valuenow={mastered}>
        <span className={styles.barDone} style={{ width: `${(mastered / total) * 100}%` }} />
        <span className={styles.barStarted} style={{ width: `${(started / total) * 100}%` }} />
      </div>
      <p className={styles.masteryText}>
        {compact ? `${mastered} из ${total}` : `Освоено ${mastered} из ${total}`}
        {!compact && due > 0 && `, пора повторить ${due}`}
        {!compact && fresh > 0 && fresh < total && `, ${pluralize(fresh, ['новая', 'новые', 'новых'])}`}
      </p>
    </div>
  );
}
