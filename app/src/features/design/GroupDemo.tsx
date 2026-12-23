import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Section } from '../../components/ui/Section';
import type { Note } from '../../types/models';
import { Deck } from '../cards/Deck';
import type { Rating } from '../cards/schedule';
import { QueueFaces } from '../deadlines/DeadlineCard';
import { HogStage } from '../group/hogs/HogStage';
import { NoteSheets } from '../notes/NoteSheets';
import { MemoryCurve } from '../quizzes/MemoryCurve';
import { Tickets } from '../quizzes/Tickets';
import { Mountain } from '../rating/Mountain';
import type { Result } from '../rating/tables';
import { Demo } from './Demo';
import styles from './DesignSystemPage.module.css';

const TODAY = '2026-10-01';

/** Имена и баллы выдуманы: на витрине не место чужим оценкам */
const CLIMBERS: Result[] = Object.entries({ Вы: 78, Аня: 94, Боря: 86, Вера: 71, Глеб: 66, Даша: 58, Егор: 41, Женя: 23 }).map(([login, total]) => ({
  login,
  total,
  groups: [],
}));

const CARDS = ['Что такое инверсия?', 'Когда ряд сходится абсолютно?', 'Чем дерево отличается от леса?'];
const RATINGS: { rating: Rating; label: string }[] = [
  { rating: 'again', label: 'Не помню' },
  { rating: 'hard', label: 'С трудом' },
  { rating: 'good', label: 'Помню' },
  { rating: 'easy', label: 'Легко' },
];

const note = (id: string, title: string, content: string): Note => ({
  id,
  title,
  content,
  createdAt: '2026-09-29T10:00:00Z',
  updatedAt: '2026-09-30T10:00:00Z',
});
const NOTES = [
  note('demo-1', 'К коллоквиуму', 'Повторить пределы.\nРазобрать два листка.\nСпросить про равномерную сходимость.'),
  note('demo-2', 'Лаба по АиСД', 'Дерево отрезков, ленивое обновление, тесты на краях.'),
];

const QUEUE = ['Аня', 'Боря', 'Вера', 'Глеб', 'Даша', 'Егор'].map((name) => ({ name, url: `#${name}` })) as Parameters<typeof QueueFaces>[0]['queue'];
const UPCOMING = [1, 1, 3, 3, 3, 7, 14].map((days, index) => ({ quiz: 'demo', index, step: 0, due: `2026-10-${String(1 + days).padStart(2, '0')}` }));

/** Крупные вещи разделов: вокруг каждой построен свой экран */
export default function GroupDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  const [card, setCard] = useState<{ at: number; last: Rating | null }>({ at: 0, last: null });
  const [draw, setDraw] = useState(0);
  const rate = (last: Rating) => setCard(({ at }) => ({ at: at + 1, last }));

  return (
    <>
      <Section title="Рейтинг" bare>
        <Mountain view="demo" results={CLIMBERS} me="Вы" picked={picked} onPick={setPicked} />
      </Section>
      <Section title="Группа и учёба">
        <Demo label="Ёжик студента · у каждого своё дело, нажатие повторяет его">
          <HogStage login="guest" className={styles.hog} />
          <HogStage login="" className={styles.hog} delay={0.2} />
        </Demo>
        <Demo label="Очередь · лица первых четырёх, остальные числом">
          <QueueFaces queue={QUEUE} me={null} />
        </Demo>
        <Demo label="Колода · карточка уходит туда, куда её отправила оценка">
          <div className={styles.table}>
            <Deck id={String(card.at)} last={card.last} left={3} open onSwipe={rate}>
              <p className={styles.card}>{CARDS[card.at % CARDS.length]}</p>
            </Deck>
            <div className={styles.rates}>
              {RATINGS.map(({ rating, label }) => (
                <Button key={rating} variant="secondary" size="sm" onClick={() => rate(rating)}>
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </Demo>
        <Demo label="Билеты · экзамен начинается с вытянутого">
          <div className={styles.table}>
            <Tickets key={draw} subjectId="aisd" name="Алгоритмы" onPick={() => setTimeout(() => setDraw(draw + 1), 700)} />
          </div>
        </Demo>
        <Demo label="Кривая памяти · когда вопросы вернутся и сколько забылось бы без них">
          <div className={styles.table}>
            <MemoryCurve upcoming={UPCOMING} today={TODAY} />
          </div>
        </Demo>
      </Section>
      <Section title="Заметки" bare>
        <NoteSheets notes={NOTES} today={TODAY} onEdit={() => undefined} onAdd={() => undefined} />
      </Section>
    </>
  );
}
