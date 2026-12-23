import { HogFigure } from '../../components/hedgehog/HogFigure';
import { holidayOn, HOLIDAYS } from '../../components/hedgehog/season';
import { Section } from '../../components/ui/Section';
import { ITMO_MARK } from '../../lib/itmoMark';
import { GREETINGS, splitAccentPeriod } from '../../data/greetings';
import logoUrl from '../../assets/logo-mask.webp';
import { toISODate } from '../../lib/dates';
import { HogStage } from '../group/hogs/HogStage';
import { Demo } from './Demo';
import styles from './DesignSystemPage.module.css';

const day = (monthDay: string) =>
  new Date(`2028-${monthDay}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '');

/** «24–25 янв», а через границу месяца — «20 дек – 10 янв» */
const dates = (from: string, to: string) => {
  if (from === to) return day(from);
  return from.slice(0, 2) === to.slice(0, 2) ? `${Number(from.slice(3))}–${day(to)}` : `${day(from)} – ${day(to)}`;
};

/** Бренд М3102: логотип, ёжик-маскот, приветствия главной. */
export function BrandDemo() {
  const now = holidayOn(toISODate(new Date()));
  const [text, period] = splitAccentPeriod(GREETINGS[0]!);
  return (
    <Section title="Бренд">
      <Demo label="Логотип · маска, красится в цвет текста">
        <span className={styles.logo} style={{ maskImage: `url(${logoUrl})` }} aria-label="ITMO | M3102" />
        <span className={`${styles.logo} ${styles.logoAccent}`} style={{ maskImage: `url(${logoUrl})` }} aria-hidden />
      </Demo>
      <Demo label="Знак ИТМО · контуром из lib/itmoMark.ts: им же подписаны вывески в видах главной">
        <svg className={styles.itmo} viewBox="0 0 948 260" role="img" aria-label="ИТМО">
          <path d={ITMO_MARK} fillRule="evenodd" />
        </svg>
        <svg className={`${styles.itmo} ${styles.itmoLine}`} viewBox="-8 -8 964 276" aria-hidden>
          <path d={ITMO_MARK} fillRule="evenodd" />
        </svg>
      </Demo>
      <Demo label="Ёжик · тот же, что в игре и на главной: рисует его код игры. Нажмите — покажет номер">
        <HogStage login="" className={styles.hog} />
        <HogFigure size={24} />
        <HogFigure size={14} />
        <span className={styles.caption}>&lt;HogStage /&gt; · &lt;HogFigure /&gt;</span>
      </Demo>
      <Demo label="Праздничные шапки · надевает сам по дате, потом возвращается к своей. Список — season.ts">
        <ul className={styles.holidays}>
          {HOLIDAYS.map(({ hat, name, from, to }) => (
            <li key={hat} data-now={hat === now?.hat || undefined}>
              <HogFigure size={24} hat={hat === 'student' ? 'itmocap' : hat} />
              <strong>{name}</strong>
              <small>{dates(from, to)}</small>
            </li>
          ))}
        </ul>
      </Demo>
      <Demo label="Приветствие главной · одиночная точка — акцентом">
        <p className={styles.greeting}>
          {text}
          <span className={styles.greetingPeriod}>{period}</span>
        </p>
        <span className={styles.caption}>src/data/greetings.ts · {GREETINGS.length} строк</span>
      </Demo>
    </Section>
  );
}
