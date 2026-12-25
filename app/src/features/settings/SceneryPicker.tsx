import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Switch } from '../../components/ui/Switch';
import { useClock } from '../../lib/useClock';
import { revealInRow } from '../../lib/revealInRow';
import { onRovingKeyDown } from '../../lib/rovingKeys';
import { SCENERIES, sceneryOn } from './scenery';
import { useSettingsStore, type Scenery } from './settingsStore';
import styles from './SceneryPicker.module.css';

const PICTURES = import.meta.glob<string>('../../assets/scenes/*.webp', { eager: true, query: '?url', import: 'default' });
const ORDER = SCENERIES.map(({ id }) => id);

/** Выбор вида главной по картинкам. Применяется сразу; на телефоне — лента, которую листают пальцем */
export function SceneryPicker() {
  const choice = useSettingsStore((state) => state.scenery);
  const setAppearance = useSettingsStore((state) => state.setAppearance);
  const { today } = useClock();
  const row = useRef<HTMLDivElement>(null);
  const active = sceneryOn(choice, today);
  const pick = (scenery: Scenery) => setAppearance({ scenery });

  // Выбранный вид может быть за краем ленты
  useEffect(() => revealInRow(row.current), [active]);

  return (
    <div className={styles.root}>
      <div
        ref={row}
        className={styles.scenes}
        role="radiogroup"
        aria-label="Вид"
        data-ice-fade
        onKeyDown={(event) => onRovingKeyDown(event, ORDER, active, pick)}
      >
        {SCENERIES.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === active}
            tabIndex={id === active ? 0 : -1}
            className={styles.scene}
            onClick={() => pick(id)}
          >
            <span className={styles.picture}>
              <img src={PICTURES[`../../assets/scenes/${id}.webp`]} width={416} height={260} alt="" loading="lazy" decoding="async" />
              {id === active && <Check size={14} strokeWidth={3} aria-hidden />}
            </span>
            {name}
          </button>
        ))}
      </div>
      <label className={`ice-setting ${styles.daily}`}>
        <span>
          <strong>Каждый день новый</strong>
        </span>
        {/* Выключили — остаётся тот вид, что сейчас на экране */}
        <Switch checked={choice === 'daily'} onChange={(on) => setAppearance({ scenery: on ? 'daily' : active })} />
      </label>
    </div>
  );
}
