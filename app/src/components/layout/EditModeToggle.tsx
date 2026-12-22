import { Eye, Pencil } from 'lucide-react';
import { useEditMode } from '../../features/settings/EditModeContext';
import { cn } from '../../lib/cn';
import { buttonClass } from '../ui/Button';
import { LiveIcon } from '../ice/LiveIcon';
import styles from './EditModeToggle.module.css';

/** Переключатель режима просмотра/редактирования. Показывает текущий режим. Скрыт у student — переключать нечего. */
export function EditModeToggle() {
  const { isEditMode, toggleEditMode, canToggleEditMode } = useEditMode();
  const Icon = isEditMode ? Pencil : Eye;

  if (!canToggleEditMode) return null;

  const label = isEditMode ? 'Редактирование' : 'Просмотр';

  return (
    <button
      type="button"
      className={cn(buttonClass('ghost', 'sm'), styles.toggle)}
      aria-pressed={isEditMode}
      aria-label={label}
      title={label}
      onClick={toggleEditMode}
    >
      <LiveIcon icon={Icon} size={14} />
      <span className={styles.label} aria-hidden>
        {label}
      </span>
    </button>
  );
}
