import { ArrowLeftRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';
import { LiveIcon } from '../ice/LiveIcon';
import { buttonLook } from '../ui/Button';
import styles from './SiteSwitch.module.css';

/** Классическое оформление собирается рядом (npm run site / npm run classic). Нет его — кнопки нет, а не ссылка в пустоту. */
// На Pages приложение в /app/, классический сайт — в корне адреса (на уровень выше); в dev приложение на /, классический — в /classic/
const CLASSIC_URL = import.meta.env.DEV ? './classic/index.html' : '../';
let available: Promise<boolean> | undefined;
const hasClassicCopy = () =>
  (available ??= fetch(CLASSIC_URL, { method: 'HEAD' }).then(
    (response) => response.ok,
    () => false,
  ));

/**
 * «Классическая версия» в ряду кнопок шапки — обычная кнопка с подписью: видно сразу, но взгляд она не забирает,
 * это переход на соседнее оформление, а не главное действие страницы. Сам переход с волной делает public/switch/site-switch.js по
 * data-site-switch; во втором оформлении такая же кнопка — в его шапке и в его фиолетовом акценте (там же).
 */
export function SiteSwitch() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void hasClassicCopy().then((ok) => alive && setReady(ok));
    return () => {
      alive = false;
    };
  }, []);
  if (!ready) return null;
  const look = buttonLook('secondary', 'sm');
  return (
    <a
      {...look}
      href={CLASSIC_URL}
      data-site-switch
      className={cn(look.className, styles.switch)}
      title="Открыть классическую версию сайта"
      aria-label="Классическая версия"
    >
      <LiveIcon icon={ArrowLeftRight} size={14} />
      <span className={styles.text}>Классическая версия</span>
    </a>
  );
}
