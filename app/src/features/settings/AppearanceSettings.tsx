import { ArrowRight, Ban, Check } from 'lucide-react';
import classicPalettes from 'virtual:classic-palettes';
import { Link } from 'react-router';
import { SECTIONS } from '../../app/navigation';
import { buttonClass } from '../../components/ui/Button';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { AccentPicker } from './AccentPicker';
import { Button } from '../../components/ui/Button';
import { slotsAlbum } from '../../lib/slotsAlbum';
import { ACCENTS, SHUFFLE_EVENT, accentColor } from './appearance';
import { PALETTE_PAIRS } from '../onboarding/palettePairs';
import { FIRST_RUN_EVENT, useSettingsStore, type DynamicTheme, type MotionLevel, type RadiusPreference, type TextSize } from './settingsStore';
import styles from './settings.module.css';
import { SceneryPicker } from './SceneryPicker';
import { SettingsRow } from './SettingsRow';
import { STYLE_OPTIONS, THEME_OPTIONS } from './themeOptions';

const ON_OFF: { value: 'on' | 'off'; label: string }[] = [
  { value: 'on', label: 'Вкл' },
  { value: 'off', label: 'Выкл' },
];

/** «Анимации»: четыре уровня, от всего до ничего */
const MOTION_OPTIONS: { value: MotionLevel; label: string }[] = [
  { value: 'full', label: 'Все' },
  { value: 'calm', label: 'Спокойные' },
  { value: 'minimal', label: 'Минимум' },
  { value: 'off', label: 'Выкл' },
];

const MOTION_HINTS: Record<MotionLevel, string> = {
  full: 'Всё движение: плавная прокрутка, фон за курсором, бегающий ёжик, появление карточек.',
  calm: 'Плавная прокрутка и переходы остаются, а фон и ёжик стоят, карточки появляются сразу.',
  minimal: 'Без сдвигов, пружин и переходов страниц, прокрутка обычная. Только быстрые смены цвета.',
  off: 'Никакого движения — как «уменьшить движение» в системе.',
};

const TEXT_OPTIONS: { value: TextSize; label: string }[] = [
  { value: 'sm', label: 'Мельче' },
  { value: 'md', label: 'Обычный' },
  { value: 'lg', label: 'Крупнее' },
  { value: 'xl', label: 'Крупный' },
];

const RADIUS_OPTIONS: { value: RadiusPreference; label: string }[] = [
  { value: 'sharp', label: 'Строгие' },
  { value: 'normal', label: 'Обычные' },
  { value: 'round', label: 'Мягкие' },
];

const DYNAMIC_OPTIONS: { value: DynamicTheme; label: string }[] = [
  { value: 'off', label: 'Выкл' },
  { value: 'launch', label: 'Запуск' },
  { value: '15', label: '15 мин' },
  { value: '60', label: 'Час' },
];

/**
 * Оформление: сверху главное (стиль, тема, палитра, анимации, скругления), тонкая настройка цветов и эффектов — в свёрнутом
 * «Свои цвета и эффекты» (владелец: настройки были перегружены). Хранится в браузере (settingsStore).
 */
export function AppearanceSettings() {
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const { accent, accent2, dynamicTheme, style, aurora, glow, motion, textSize, radius, setAppearance } = useSettingsStore();
  const album = slotsAlbum();
  // Те же пары, что в окне быстрой настройки (по умолчанию, пять палитр группы, две готовые), и палитры группы из капсул «Колючего куша»
  const palettes = [
    ...PALETTE_PAIRS,
    ...classicPalettes.palettes
      .filter((item) => !item.base && album[`pal:${item.id}`])
      .map(({ id, name, a, b }) => ({ id: `group-${id}`, name, a, b })),
  ];
  const lockedNote = dynamicTheme === 'off' ? undefined : 'Сейчас цвета ведёт «Динамическая тема» — выключите её ниже, чтобы выбрать свои.';

  return (
    <>
      <SettingsRow label="Стиль" description="Minimalism — чистые поверхности, Aurora — вид на горизонте, Liquid Glass — тот же вид под стеклом.">
        <SegmentedControl label="Стиль" options={STYLE_OPTIONS} value={style} onChange={(value) => setAppearance({ style: value })} />
      </SettingsRow>

      <SettingsRow wide label="Вид" description="Живая картина на главной и тихий фон остальных страниц. Свет в ней — по времени суток.">
        <SceneryPicker />
      </SettingsRow>

      <SettingsRow label="Тема" description="«Системная» — как на вашем устройстве. Общая с классической версией.">
        <SegmentedControl label="Тема" options={THEME_OPTIONS} value={theme} onChange={setTheme} />
      </SettingsRow>

      {palettes.length > 0 && (
        <SettingsRow label="Палитра" description="Пара цветов кнопок и выделений. Свои цвета — ниже, в «Свои цвета и эффекты».">
          <div className={styles.swatches} role="radiogroup" aria-label="Палитра">
            {palettes.map((item) => {
              const on = accent === item.a && accent2 === item.b;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={item.name}
                  title={item.name}
                  className={styles.swatch}
                  style={{ '--swatch': `linear-gradient(135deg, ${accentColor(item.a)}, ${accentColor(item.b)})` } as React.CSSProperties}
                  // Явный выбор палитры выключает динамическую тему — иначе выбранная пара не была бы видна
                  onClick={() => setAppearance({ accent: item.a, accent2: item.b, dynamicTheme: 'off' })}
                >
                  {on && <Check size={14} strokeWidth={3} aria-hidden />}
                </button>
              );
            })}
          </div>
        </SettingsRow>
      )}

      <SettingsRow label="Анимации" description={MOTION_HINTS[motion]}>
        <SegmentedControl label="Анимации" options={MOTION_OPTIONS} value={motion} onChange={(value) => setAppearance({ motion: value })} />
      </SettingsRow>

      <SettingsRow label="Скругления" description="Углы карточек, кнопок и полей. Общие с классической версией.">
        <SegmentedControl label="Скругления" options={RADIUS_OPTIONS} value={radius} onChange={(value) => setAppearance({ radius: value })} />
      </SettingsRow>

      <details className={styles.more}>
        <summary className={styles.moreSummary}>Свои цвета и эффекты</summary>

        <SettingsRow label="Размер текста" description="Во всём сайте, включая конспекты. Отступы и кнопки не меняются.">
          <SegmentedControl
            label="Размер текста"
            options={TEXT_OPTIONS}
            value={textSize ?? 'md'}
            onChange={(value) => {
              setAppearance({ textSize: value });
              // При загрузке data-text ставит index.html до React; здесь — сразу при выборе (так код не лежит в главном куске)
              document.documentElement.dataset.text = value;
            }}
          />
        </SettingsRow>

        <SettingsRow label="Акцент" description="Цвет кнопок, выделений и свечения. Можно выбрать свой." lockedNote={lockedNote}>
          <div className={styles.swatches} role="radiogroup" aria-label="Цвет акцента">
            {ACCENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={accent === item.id}
                aria-label={item.name}
                title={item.name}
                className={styles.swatch}
                style={{ '--swatch': item.color } as React.CSSProperties}
                onClick={() => setAppearance({ accent: item.id })}
              >
                {accent === item.id && <Check size={14} strokeWidth={3} aria-hidden />}
              </button>
            ))}
            <AccentPicker accent={accent} onChange={(value) => setAppearance({ accent: value })} />
          </div>
        </SettingsRow>

        <SettingsRow
          label="Второй акцент"
          description="Второе перо: поля тетради, отметки сдач и рисунки предметов. «Авто» — соседний по кругу оттенок, «Нет» — тот же цвет."
          lockedNote={lockedNote}
        >
          <div className={styles.swatches} role="radiogroup" aria-label="Второй акцент">
            <button
              type="button"
              role="radio"
              aria-checked={accent2 === 'auto'}
              aria-label="Авто"
              title="Авто"
              className={styles.swatch}
              style={{ '--swatch': 'var(--accent-gradient)' } as React.CSSProperties}
              onClick={() => setAppearance({ accent2: 'auto' })}
            >
              {accent2 === 'auto' && <Check size={14} strokeWidth={3} aria-hidden />}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={accent2 === 'none'}
              aria-label="Без второго акцента"
              title="Без второго акцента"
              className={styles.swatch}
              style={{ '--swatch': 'var(--color-bg-hover)' } as React.CSSProperties}
              onClick={() => setAppearance({ accent2: 'none' })}
            >
              {accent2 === 'none' ? (
                <Check size={14} strokeWidth={3} aria-hidden />
              ) : (
                <Ban size={14} strokeWidth={2} aria-hidden className={styles.pipette} />
              )}
            </button>
            {ACCENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={accent2 === item.id}
                aria-label={item.name}
                title={item.name}
                className={styles.swatch}
                style={{ '--swatch': item.color } as React.CSSProperties}
                onClick={() => setAppearance({ accent2: item.id })}
              >
                {accent2 === item.id && <Check size={14} strokeWidth={3} aria-hidden />}
              </button>
            ))}
          </div>
        </SettingsRow>

        <SettingsRow
          label="Динамическая тема"
          description="Сама подбирает новую пару акцентов и плавно переходит к ней: при каждом открытии, раз в 15 минут или раз в час. Пока она включена, свои акценты выше не действуют."
        >
          <SegmentedControl
            label="Динамическая тема"
            options={DYNAMIC_OPTIONS}
            value={dynamicTheme}
            onChange={(value) => setAppearance({ dynamicTheme: value })}
          />
          {dynamicTheme !== 'off' && (
            <Button variant="secondary" size="sm" onClick={() => dispatchEvent(new Event(SHUFFLE_EVENT))}>
              Сменить сейчас
            </Button>
          )}
        </SettingsRow>

        {style === 'aurora' && (
          <SettingsRow label="Вид на фоне страниц" description="Тот же вид, что на главной, но тихо и в цвете акцента.">
            <SegmentedControl
              label="Вид на фоне страниц"
              options={ON_OFF}
              value={aurora ? 'on' : 'off'}
              onChange={(value) => setAppearance({ aurora: value === 'on' })}
            />
          </SettingsRow>
        )}

        {style !== 'minimal' && (
          <SettingsRow label="Свечение" description="Подсветка и светящаяся рамка под курсором, светящиеся кнопки.">
            <SegmentedControl
              label="Свечение"
              options={ON_OFF}
              value={glow ? 'on' : 'off'}
              onChange={(value) => setAppearance({ glow: value === 'on' })}
            />
          </SettingsRow>
        )}
      </details>

      <div className={styles.links}>
        <Button variant="secondary" size="sm" onClick={() => dispatchEvent(new Event(FIRST_RUN_EVENT))}>
          Быстрая настройка
        </Button>
        <Link to={SECTIONS.design.path} className={buttonClass('ghost', 'sm')}>
          Дизайн-система
          <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
        </Link>
      </div>
    </>
  );
}
