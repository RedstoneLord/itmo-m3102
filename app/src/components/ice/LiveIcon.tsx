import type { LucideIcon } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';

type Live = typeof import('./liveIcons');
let live: Live | null = null;
let asked = false;
const waiting = new Set<() => void>();
const subscribe = (notify: () => void) => {
  waiting.add(notify);
  return () => waiting.delete(notify);
};

/** Движение иконок — не нужно для первого показа: грузится, когда браузер освободился. Не загрузилось — остаются обычные */
export function loadLiveIcons(root: HTMLElement) {
  if (asked) return;
  asked = true;
  const load = async () => {
    try {
      const next = await import('./liveIcons');
      next.mountLive(root);
      live = next;
      for (const notify of waiting) notify();
    } catch {
      asked = false;
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => void load(), { timeout: 4000 });
  else setTimeout(() => void load(), 1200);
}

interface LiveIconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
}

/**
 * Иконка сайта. Сначала — обычная lucide, потом тот же рисунок из набора Ice: он двигается, когда на кнопку, ссылку или
 * плитку наводят курсор, и перетекает в другой, если иконку сменили. Чего в наборе нет, двигается по списку MOVES в liveIcons.ts.
 */
export function LiveIcon({ icon: Icon, size = 16, className }: LiveIconProps) {
  const kit = useSyncExternalStore(subscribe, () => live);
  const name = kit?.nameOf(Icon);
  if (!kit || !name) return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden />;
  return <Drawing name={name} draw={kit.draw} size={size} className={className} />;
}

function Drawing({ name, draw, size, className }: { name: string; draw: Live['draw']; size: number; className?: string }) {
  // Рисует React только первый раз: дальше содержимое меняет сам набор, когда видит новое имя
  const [first] = useState(() => ({ name, html: { __html: draw(name) } }));
  return (
    <i
      className={className}
      data-ice-icon={name}
      data-ice-drawn={first.name}
      aria-hidden="true"
      // У рисунка набора ширина 1.3em
      style={{ fontSize: size / 1.3 }}
      dangerouslySetInnerHTML={first.html}
    />
  );
}
