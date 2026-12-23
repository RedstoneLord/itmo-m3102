import type { CSSProperties } from 'react';
import { Button } from '../../components/ui/Button';
import { Section } from '../../components/ui/Section';
import { ACCENTS, SHUFFLE_EVENT } from '../settings/appearance';
import { useSettingsStore } from '../settings/settingsStore';
import { Demo } from './Demo';
import styles from './DesignSystemPage.module.css';

/** «Сияние»: акценты, свечение карточек и кнопок, фон. Всё переключается в «Настройки → Оформление». */
export function AppearanceDemo() {
  const { accent, accent2, dynamicTheme, setAppearance } = useSettingsStore();

  return (
    <Section title="Оформление и свет">
      <Demo label="Акцент · --accent-base; оттенки из него считает tokens.css">
        <div className={styles.accentRow}>
          {ACCENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.accentChip}
              data-active={accent === item.id}
              style={{ '--chip': item.color } as CSSProperties}
              onClick={() => setAppearance({ accent: item.id })}
            >
              <span />
              {item.name}
            </button>
          ))}
        </div>
      </Demo>
      <Demo label="Второй акцент · --pen-2: поля тетради, отметки сдач, рисунки предметов. «Авто» — первый цвет, повёрнутый по оттенку">
        <div className={styles.accentRow}>
          <button
            type="button"
            className={styles.accentChip}
            data-active={accent2 === 'none'}
            style={{ '--chip': 'var(--color-bg-hover)' } as CSSProperties}
            onClick={() => setAppearance({ accent2: 'none' })}
          >
            <span />
            Нет
          </button>
          <button
            type="button"
            className={styles.accentChip}
            data-active={accent2 === 'auto'}
            style={{ '--chip': 'var(--accent-gradient)' } as CSSProperties}
            onClick={() => setAppearance({ accent2: 'auto' })}
          >
            <span />
            Авто
          </button>
          {ACCENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.accentChip}
              data-active={accent2 === item.id}
              style={{ '--chip': item.color } as CSSProperties}
              onClick={() => setAppearance({ accent2: item.id })}
            >
              <span />
              {item.name}
            </button>
          ))}
        </div>
        <div className={styles.gradientStrip} />
        <div className={styles.gradientSoft} />
        <div className={styles.glowRow}>
          <Button variant="primary">Главная кнопка</Button>
        </div>
      </Demo>
      <Demo label="Динамическая тема · новая пара акцентов при запуске, раз в 15 минут или раз в час. Пока включена, свой выбор не действует">
        <div className={styles.glowRow}>
          <Button
            variant="secondary"
            onClick={() => {
              if (dynamicTheme === 'off') setAppearance({ dynamicTheme: 'launch' });
              else dispatchEvent(new Event(SHUFFLE_EVENT));
            }}
          >
            {dynamicTheme === 'off' ? 'Включить (при запуске)' : 'Сменить пару сейчас'}
          </Button>
          {dynamicTheme !== 'off' && (
            <Button variant="ghost" onClick={() => setAppearance({ dynamicTheme: 'off' })}>
              Выключить
            </Button>
          )}
        </div>
      </Demo>
      <Demo label="Свечение · data-spot: наведите — край загорится под курсором">
        <div className={styles.glowRow}>
          {['Конспекты', 'Записи лекций', 'Лабораторные'].map((name) => (
            <div key={name} className={styles.glowCard} data-spot>
              <strong>{name}</strong>
              <small>Карточка с подсветкой</small>
            </div>
          ))}
        </div>
      </Demo>
      <Demo label="Кнопки · главная — первым акцентом">
        <Button variant="primary">Главное действие</Button>
        <Button variant="secondary">Обычное</Button>
        <Button variant="ghost">Тихое</Button>
      </Demo>
    </Section>
  );
}
