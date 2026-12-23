import styles from './RoomSign.module.css';

// ice-own-file: фонарь с табличкой — часть картинки главной, а не значок

/** Сколько знаков помещается на табличке: «2240», «1405-1». Имя аудитории словами на неё не ляжет — фонарь стоит без таблички */
const FITS = 7;

/**
 * Петербургский фонарь на холме, а на нём — табличка с аудиторией ближайшей пары: куда идти, видно с одного взгляда. В сумерках
 * фонарь зажигается (--lit ставит sceneStage.ts), табличка — световая, как знаки с номерами домов. Только картинка: словами
 * аудитория написана рядом (NextClassBlock).
 */
export function RoomSign({ room, cells }: { room?: string; cells?: boolean }) {
  const short = room && room.length <= FITS ? room : undefined;
  return (
    <div className={styles.sign} data-cells={cells || undefined}>
      {cells && (
        // Клетки 3×3: из каждой берётся одна точка и растягивается на всю клетку
        <svg className={styles.filter}>
          <filter id="cells" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
            <feFlood x="1" y="1" width="1" height="1" />
            <feComposite width="3" height="3" />
            <feTile result="grid" />
            <feComposite in="SourceGraphic" in2="grid" operator="in" />
            <feMorphology operator="dilate" radius="1" />
          </filter>
        </svg>
      )}
      <svg className={styles.post} viewBox="0 0 200 310">
        {/* столб с кольцами и чугунным основанием */}
        <path d="M33,302V290H36V236H34V230H37.4V74H42.6V230H46V236H44V290H47V302Z" />
        <path d="M34,108H46V112H34Z M31,290H49V296H31Z M28,298H52V310H28Z" />
        {/* шапка фонаря */}
        <path d="M22,28L30,14H50L58,28Z M35,14L37,7H43L45,14Z" />
        <circle cx="40" cy="5" r="3" />
        <path d="M29,66H51L47,74H33Z" />
        {short && (
          <>
            {/* кронштейн с завитком */}
            <path d="M42,96H164V100H42Z" data-ledge="arm" />
            <path className={styles.scroll} d="M43,132C66,130 78,120 84,100M66,121c-9,-3 -8,-14 0,-13c6,1 6,9 1,9" />
            <circle cx="165" cy="98" r="3.6" />
          </>
        )}
      </svg>
      <span className={styles.head} data-lamp />
      {short && (
        <span key={short} className={styles.plate} data-plate data-long={short.length > 4 || undefined}>
          {short}
        </span>
      )}
    </div>
  );
}
