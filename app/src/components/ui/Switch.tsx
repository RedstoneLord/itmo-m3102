import styles from './Switch.module.css';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Название для скринридера. Не нужно, если переключатель стоит внутри <label> */
  label?: string;
  disabled?: boolean;
}

/** «Включено / выключено» — действует сразу. Вид — .control.switch набора; отметка в списке дел — это Checkbox */
export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`control switch ${styles.root}`}
      onClick={() => onChange(!checked)}
    >
      <i aria-hidden />
    </button>
  );
}
