import type { CSSProperties } from 'react';
import { daysBetween } from '../../lib/dates';
import { pluralize } from '../../lib/pluralize';
import type { ISODate } from '../../types/models';
import { curve, dayX, kept, keptWithout, LAST_DAY } from './memory';
import { REVIEW_STEPS, type ReviewCard } from './quizStore';
import styles from './MemoryCurve.module.css';

const W = 1000;
const H = 190;
const NAMES = ['через день', 'три дня', 'неделя', 'две недели'];
const left = (day: number) => ({ '--x': dayX(day) }) as CSSProperties;

/**
 * Почему вопросы возвращаются: без повторений забывается за пару дней, а с каждым возвращением линия падает медленнее.
 * Под ней — ваши вопросы на своих днях.
 */
export function MemoryCurve({ upcoming, today }: { upcoming: ReviewCard[]; today: ISODate }) {
  const spans = [0, ...REVIEW_STEPS, LAST_DAY];
  const byDay = new Map<number, number>();
  for (const { due } of upcoming) {
    const day = daysBetween(today, due);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  return (
    <figure className={styles.figure}>
      <div className={styles.plot}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          <path className={styles.without} d={curve(0, LAST_DAY, keptWithout, W, H)} />
          {spans.slice(0, -1).map((from, at) => (
            <path key={from} className={styles.with} d={curve(from, spans[at + 1]!, (day) => kept(day, day >= spans[at + 1]!), W, H)} />
          ))}
          {REVIEW_STEPS.map((day) => (
            <path key={day} className={styles.jump} d={`M${dayX(day) * W} ${(1 - kept(day, true)) * H}V0`} />
          ))}
        </svg>
        {REVIEW_STEPS.map((day, at) => (
          <span key={day} className={styles.step} style={left(day)}>
            <i />
            <span>{NAMES[at]}</span>
          </span>
        ))}
        <span className={styles.lost} style={left(4.4)}>
          без повторений
        </span>
      </div>
      {byDay.size > 0 && (
        <ol className={styles.days} aria-label="Когда вернутся вопросы">
          {[...byDay]
            .sort(([a], [b]) => a - b)
            .map(([day, count]) => (
              <li key={day} style={left(Math.min(day, LAST_DAY))}>
                <b>{count}</b>
                <span className="sr-only">
                  {pluralize(count, ['вопрос', 'вопроса', 'вопросов'])} через {pluralize(day, ['день', 'дня', 'дней'])}
                </span>
              </li>
            ))}
        </ol>
      )}
      <figcaption>
        Ошибка в тесте возвращается четыре раза, и с каждым разом забывается медленнее. Верный ответ отодвигает вопрос дальше, ошибка начинает круг
        заново.
      </figcaption>
    </figure>
  );
}
