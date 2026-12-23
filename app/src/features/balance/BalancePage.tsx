import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Switch } from '../../components/ui/Switch';
import { pluralize } from '../../lib/pluralize';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { useBalanceStore, type Best } from './balanceStore';
import { Orchard } from './Orchard';
import orchard from './Orchard.module.css';
import { finished, hang, next, start, turn, type Play } from './play';
import styles from './BalancePage.module.css';

const SIZES = [8, 12, 16];
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const misses = (count: number) => (count ? pluralize(count, ['промах', 'промаха', 'промахов']) : 'без промахов');
const result = (best: Best) => `${misses(best.misses)}, ${clock(best.seconds)}`;

/** «Равновесие»: АВЛ-дерево руками. Числа вешаются по порядку, а каждый перевес надо убрать поворотами из лекции 11 */
export function BalancePage() {
  const { size, best, deltas, setSize, setDeltas, finish } = useBalanceStore();
  const [play, setPlay] = useState<Play>(() => start(size));
  const [end, setEnd] = useState<(Best & { record: boolean }) | null>(null);
  const since = useRef(Date.now());
  const lecture = useLectureNotesStore((state) => state.lectureNotes.find(({ title }) => /АВЛ/i.test(title))?.id);

  function restart(length = size) {
    since.current = Date.now();
    setEnd(null);
    setPlay(start(length));
  }
  function go(after: Play) {
    // Время идёт с первого хода, а не пока человек читает правила
    if (play.move === 0) since.current = Date.now();
    setPlay(after);
    if (!finished(after)) return;
    const own = { misses: after.misses, seconds: Math.round((Date.now() - since.current) / 1000) };
    setEnd({ ...own, record: finish(after.order.length, own) });
  }

  const now = next(play);
  const queue = play.order.slice(play.hung, play.hung + 4);
  const record = best[size];

  return (
    <>
      <PageHeader
        title="Равновесие"
        subtitle={
          <>
            Вешайте числа по местам и не давайте дереву перевесить. Правила — из{' '}
            {lecture ? <Link to={`/materials/${encodeURIComponent(lecture)}`}>лекции про АВЛ-деревья</Link> : 'лекции про АВЛ-деревья'}.
          </>
        }
        actions={
          <SegmentedControl
            label="Сколько чисел"
            options={SIZES.map((value) => ({ value: String(value), label: String(value) }))}
            value={String(size)}
            onChange={(value) => {
              setSize(Number(value));
              restart(Number(value));
            }}
          />
        }
      />
      <div className={styles.bar}>
        <p className={styles.next}>
          <span>{now === undefined ? 'Все числа на дереве' : 'На очереди'}</span>
          {/* Очередь — те же яблоки: повесили первое, и остальные подвинулись */}
          <AnimatePresence mode="popLayout" initial={false}>
            {queue.map((key, at) => (
              <motion.b
                key={key}
                layout="position"
                className={orchard.fruit}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: at ? 0.62 : 1, scale: at ? 0.76 : 1 }}
                exit={{ opacity: 0, scale: 0.3 }}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              >
                {key}
              </motion.b>
            ))}
          </AnimatePresence>
        </p>
        <p className={styles.score}>
          <span>
            {play.hung} из {play.order.length}
          </span>
          <span>{misses(play.misses)}</span>
        </p>
      </div>
      <Orchard
        play={play}
        deltas={deltas}
        onHang={(at) => go(hang(play, at))}
        onTurn={(step) => go(turn(play, step))}
        ending={
          end && (
            <>
              <strong>{end.misses === 0 ? 'Идеальное равновесие!' : 'Дерево ровное!'}</strong>
              <span>
                {pluralize(play.turns, ['поворот', 'поворота', 'поворотов'])}, {result(end)}.{' '}
                {end.record ? 'Это ваш лучший результат.' : record && `Лучший: ${result(record)}.`}
              </span>
              <Button variant="primary" size="sm" icon={RotateCcw} onClick={() => restart()}>
                Ещё дерево
              </Button>
            </>
          )
        }
      />
      <div className={styles.foot}>
        <label className={styles.option}>
          <Switch checked={deltas} onChange={setDeltas} />
          Показывать Δh, разницу высот
        </label>
        {record && (
          <p>
            Лучший на {size}: {result(record)}
          </p>
        )}
        <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => restart()}>
          Начать заново
        </Button>
      </div>
    </>
  );
}
