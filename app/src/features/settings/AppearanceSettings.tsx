import { ArrowRight } from 'lucide-react';
import classicPalettes from 'virtual:classic-palettes';
import { Link } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { SECTIONS } from '../../app/navigation';
import { Button, buttonClass } from '../../components/ui/Button';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { slotsAlbum } from '../../lib/slotsAlbum';
import { PALETTE_PAIRS } from '../onboarding/palettePairs';
import { ACCENTS, SHUFFLE_EVENT, accentColor, parseCustomAccent } from './appearance';
import { OWN_COLOR, OwnColor } from './OwnColor';
import { ScenePreview } from './ScenePreview';
import { SceneryPicker } from './SceneryPicker';
import {
  FIRST_RUN_EVENT,
  useSettingsStore,
  type AppStyle,
  type DynamicTheme,
  type MotionLevel,
  type RadiusPreference,
  type TextSize,
} from './settingsStore';
import { SettingsGroup, SettingsRow, SettingsSwitch } from './SettingsRow';
import styles from './AppearanceSettings.module.css';
import { Swatches, type Swatch } from './Swatches';
import { STYLE_OPTIONS, THEME_OPTIONS } from './themeOptions';

const STYLE_HINTS: Record<AppStyle, string> = {
  minimal: 'Ровные поверхности, никаких картин за страницей.',
  aurora: 'Выбранный вид тихо стоит на горизонте страниц.',
  glass: 'Вид — во всё окно, поверх него матовое стекло.',
};

/** «Анимации»: четыре уровня, от всего до ничего */
const MOTION_OPTIONS: { value: MotionLevel; label: string }[] = [
  { value: 'full', label: 'Все' },
  { value: 'calm', label: 'Спокойные' },
  { value: 'minimal', label: 'Минимум' },
  { value: 'off', label: 'Выкл' },
];

const MOTION_HINTS: Record<MotionLevel, string> = {
  full: 'Ёжик бегает, вид живёт, страницы сменяются плавно.',
  calm: 'Переходы плавные, а вид и ёжик стоят на месте.',
  minimal: 'Только быстрая смена цвета, без сдвигов и пружин.',
  off: 'Никакого движения.',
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
  { value: 'off', label: 'Нет' },
  { value: 'launch', label: 'При входе' },
  { value: '15', label: '15 мин' },
  { value: '60', label: 'Час' },
];

const ACCENT_SWATCHES: Swatch[] = ACCENTS.map(({ id, name, color }) => ({ value: id, name, fill: color }));

/**
 * Оформление: рядом с листами настроек — живой вид (ScenePreview), на нём сразу видно выбранное. Листа три: вид, цвет, текст и
 * движение; свои акценты свёрнуты (владелец: настройки были перегружены). Хранится в браузере (settingsStore).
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
  const palette = palettes.find((item) => accent === item.a && accent2 === item.b);
  const dynamic = dynamicTheme !== 'off';
  const lockedNote = dynamic ? 'Сейчас цвета меняются сами — выключите это ниже, чтобы выбрать свои.' : undefined;

  return (
    <div className={styles.page}>
      <aside className={styles.preview} aria-label="Как это выглядит">
        <ScenePreview />
      </aside>

      <div className={styles.groups}>
        <SettingsGroup title="Вид">
          <div className={styles.scenery}>
            <SceneryPicker />
          </div>
          {style === 'aurora' && (
            <SettingsSwitch
              label="Вид на фоне страниц"
              description="Тот же вид, но тихо и в цвете акцента."
              checked={aurora}
              onChange={(value) => setAppearance({ aurora: value })}
            />
          )}
        </SettingsGroup>

        <SettingsGroup title="Стиль и цвет">
          <SettingsRow label="Стиль" description={STYLE_HINTS[style]}>
            <SegmentedControl label="Стиль" options={STYLE_OPTIONS} value={style} onChange={(value) => setAppearance({ style: value })} />
          </SettingsRow>

          <SettingsRow label="Тема" description="Общая с классической версией.">
            <SegmentedControl label="Тема" options={THEME_OPTIONS} value={theme} onChange={setTheme} />
          </SettingsRow>

          <SettingsRow wide label="Палитра" description={dynamic ? 'Меняется сама' : (palette?.name ?? 'Сейчас выбраны свои цвета')}>
            <Swatches
              label="Палитра"
              items={palettes.map(({ id, name, a, b }) => ({
                value: id,
                name,
                fill: `linear-gradient(135deg, ${accentColor(a)} 50%, ${accentColor(b)} 50%)`,
              }))}
              value={dynamic ? null : (palette?.id ?? null)}
              // Явный выбор палитры выключает динамическую тему — иначе выбранная пара не была бы видна
              onPick={(id) => {
                const { a, b } = palettes.find((item) => item.id === id)!;
                setAppearance({ accent: a, accent2: b, dynamicTheme: 'off' });
              }}
            />
          </SettingsRow>

          <details className={styles.more}>
            <summary>Свои цвета</summary>
            <SettingsRow wide label="Главный" description="Кнопки, выделения, небо и холмы." lockedNote={lockedNote}>
              <Swatches
                label="Цвет акцента"
                items={[
                  ...ACCENT_SWATCHES,
                  {
                    value: 'own',
                    name: 'Свой цвет',
                    fill: parseCustomAccent(accent) ? accentColor(accent) : 'var(--color-bg-hover)',
                    sign: 'own',
                  },
                ]}
                value={parseCustomAccent(accent) ? 'own' : accent}
                onPick={(value) => setAppearance({ accent: value !== 'own' ? value : parseCustomAccent(accent) ? accent : OWN_COLOR })}
              />
              <OwnColor accent={accent} onChange={(value) => setAppearance({ accent: value })} />
            </SettingsRow>

            <SettingsRow wide label="Второй" description="Закат, отметки сдач и рисунки предметов." lockedNote={lockedNote}>
              <Swatches
                label="Второй акцент"
                items={[
                  { value: 'auto', name: 'Авто: соседний оттенок', fill: 'var(--accent-gradient)' },
                  { value: 'none', name: 'Без второго цвета', fill: 'var(--color-bg-hover)', sign: 'none' },
                  ...ACCENT_SWATCHES,
                ]}
                value={accent2}
                onPick={(value) => setAppearance({ accent2: value })}
              />
            </SettingsRow>

            <SettingsRow label="Цвета меняются сами" description="Новая пара подбирается сама, переход плавный.">
              <SegmentedControl
                label="Динамическая тема"
                options={DYNAMIC_OPTIONS}
                value={dynamicTheme}
                onChange={(value) => setAppearance({ dynamicTheme: value })}
              />
              {dynamic && (
                <Button variant="secondary" size="sm" onClick={() => dispatchEvent(new Event(SHUFFLE_EVENT))}>
                  Сменить сейчас
                </Button>
              )}
            </SettingsRow>
          </details>
        </SettingsGroup>

        <SettingsGroup title="Текст и движение">
          <SettingsRow label="Размер текста" description="Во всём сайте, включая конспекты.">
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

          <SettingsRow label="Скругления" description="Углы листов, кнопок и полей.">
            <SegmentedControl label="Скругления" options={RADIUS_OPTIONS} value={radius} onChange={(value) => setAppearance({ radius: value })} />
          </SettingsRow>

          <SettingsRow label="Анимации" description={MOTION_HINTS[motion]}>
            <SegmentedControl label="Анимации" options={MOTION_OPTIONS} value={motion} onChange={(value) => setAppearance({ motion: value })} />
          </SettingsRow>

          {style !== 'minimal' && (
            <SettingsSwitch
              label="Свечение"
              description="Свет под курсором и на главных кнопках."
              checked={glow}
              onChange={(value) => setAppearance({ glow: value })}
            />
          )}
        </SettingsGroup>

        <div className={styles.links}>
          <Button variant="secondary" size="sm" onClick={() => dispatchEvent(new Event(FIRST_RUN_EVENT))}>
            Быстрая настройка
          </Button>
          <Link to={SECTIONS.design.path} className={buttonClass('ghost', 'sm')}>
            Дизайн-система
            <LiveIcon icon={ArrowRight} size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
