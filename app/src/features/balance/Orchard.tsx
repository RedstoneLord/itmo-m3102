import { Redo2, Undo2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { HogFigure } from '../../components/hedgehog/HogFigure';
import { usePrefersReducedMotion } from '../../lib/motion';
import { cn } from '../../lib/cn';
import { height, heavy, layout, type Step } from './avl';
import { next, type Play } from './play';
import { useSway, type Hung } from './sway';
import styles from './Orchard.module.css';

interface OrchardProps {
  play: Play;
  deltas: boolean;
  onHang: (at: number) => void;
  onTurn: (step: Step) => void;
  /** Чем кончилась партия: ёжик говорит это вместо подсказки, а дерево остаётся на виду */
  ending?: ReactNode;
}

/** Ёжик отвечает на каждый ход: прыжок — повесили, кувырок — дерево выровнялось, приседание — промах */
function react(hog: HTMLElement, move: 'hop' | 'flip' | 'no') {
  if (!hog.animate) return;
  if (move === 'no') {
    hog.animate(
      { translate: ['0', '-5px', '5px', '-3px', '0'], scale: ['1', '1.05 0.9', '1.05 0.9', '1.02 0.96', '1'] },
      { duration: 380, easing: 'ease-in-out' },
    );
    return;
  }
  const duration = move === 'flip' ? 620 : 380;
  const up = move === 'flip' ? '0 -46px' : '0 -15px';
  // Подъём замедляется, падение ускоряется, а вращение идёт ровно — поэтому это две отдельные анимации
  hog.animate(
    [
      { translate: '0 0', scale: '1', easing: 'ease-in-out' },
      { translate: '0 3px', scale: '1.1 0.86', offset: 0.14, easing: 'cubic-bezier(0.15, 0.6, 0.4, 1)' },
      { translate: up, scale: '0.97 1.04', offset: 0.5, easing: 'cubic-bezier(0.6, 0, 0.85, 0.4)' },
      { translate: '0 2px', scale: '1.1 0.88', offset: 0.86, easing: 'ease-out' },
      { translate: '0 0', scale: '1' },
    ],
    { duration },
  );
  if (move === 'flip')
    hog.animate({ rotate: ['0deg', '360deg'] }, { duration: duration * 0.72, delay: duration * 0.14, easing: 'cubic-bezier(0.35, 0.1, 0.65, 0.9)' });
}

/** Столько от середины яблока до края кнопки поворота: ближе к краю экрана обе кнопки встают с одной стороны, px */
const HALF = 74;
const signed = (delta: number) => (delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '0');

/** Дерево-мобиль: яблоки висят на ветках, перевес кренит их, а ёжик снизу подсказывает */
export function Orchard({ play, deltas, onHang, onTurn, ending }: OrchardProps) {
  const root = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLDivElement>(null);
  const hog = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const still = usePrefersReducedMotion();
  const key = next(play);
  const turning = Boolean(play.plan);

  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry!.contentRect.width)));
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);
  // Дерево выровнялось или повернулось — кнопки поворота прячутся вместе с выбором. До отрисовки: иначе старые мелькают на новом дереве
  useLayoutEffect(() => setPicked(null), [play.hung, play.turns, turning]);

  const small = width < 560;
  const { nodes, slots, hung } = useMemo(() => {
    const room = Math.max(6, play.hung + 1);
    const { nodes, slots } = layout(play.tree, Math.min(small ? 46 : 78, (width - 28) / room), small ? 58 : 68);
    const id = (key: number | null) => (key === null ? null : `n${key}`);
    // Почка живёт между двумя числами, и после поворота это всё та же почка — она едет вместе с деревом
    const buds = slots.map((slot) => ({
      ...slot,
      id: `s${nodes[slot.at - 1]?.key ?? ''}`,
      left: nodes[slot.at - 1]?.key,
      right: nodes[slot.at]?.key,
    }));
    const hung: Hung[] = [
      ...nodes.map(({ key, x, y, parent }) => ({ id: `n${key}`, x, y, parent: id(parent), from: key, to: key })),
      ...buds.map(({ id: bud, x, y, parent, left = -Infinity, right = Infinity }) => ({ id: bud, x, y, parent: id(parent), from: left, to: right })),
    ];
    return { nodes, slots: buds, hung };
  }, [play.tree, play.hung, small, width]);
  const sag = heavy(play.tree)?.key;
  const shown = !turning && key !== undefined;
  const push = useSway(tree, hung, still);

  const last = useRef(play);
  useEffect(() => {
    const before = last.current;
    last.current = play;
    if (play.move === before.move || play.move === 0) return;
    // Промах — дерево мотает головой; новое яблоко — ветка под ним проседает
    if (play.wrong) push(play.move % 2 ? 190 : -190, 0);
    else if (play.hung > before.hung)
      push(0, 150, [`n${play.order[before.hung]}`, `n${nodes.find((node) => node.key === play.order[before.hung])?.parent}`]);
    if (!still && hog.current) react(hog.current, play.wrong ? 'no' : play.turns > before.turns && !play.plan ? 'flip' : 'hop');
  }, [play, nodes, push, still]);

  function onKeyDown(event: KeyboardEvent, node: number) {
    if (!turning || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    onTurn({ key: node, turn: event.key === 'ArrowLeft' ? 'left' : 'right' });
  }

  return (
    <div
      ref={root}
      className={styles.orchard}
      data-turning={turning || undefined}
      style={{ '--apple': `${small ? 34 : 42}px`, '--gap': `${Math.max(24, slots.length > 1 ? slots[1]!.x - slots[0]!.x : 60)}px` } as CSSProperties}
      onClick={(event) => event.target === event.currentTarget && setPicked(null)}
    >
      <svg className={styles.bough} viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden>
        <path d="M0 6C220 30 420 34 600 30S1010 4 1200 14V0H0Z" />
      </svg>
      <i className={styles.leaves} aria-hidden />

      {width > 0 && (
        <div ref={tree} className={styles.tree}>
          <svg className={styles.twigs} aria-hidden>
            {slots.map(({ id }) => (
              <line key={id} data-twig={id} className={styles.shoot} data-off={!shown || undefined} />
            ))}
            {nodes.map(({ key: node, parent }) => (
              <line key={node} data-twig={`n${node}`} style={{ strokeWidth: parent === null ? 7 : 3 + Math.min(3, height(subtree(play, node))) }} />
            ))}
          </svg>

          {nodes.map(({ key: node, x, delta }) => (
            <div key={node} data-body={`n${node}`} className={styles.spot} style={{ zIndex: picked === node ? 3 : 2 }}>
              <button
                type="button"
                className={cn(styles.fruit, styles.apple)}
                disabled={!turning}
                aria-pressed={turning ? picked === node : undefined}
                aria-label={`${node}, перевес ${signed(delta)}`}
                data-heavy={node === sag || undefined}
                onClick={() => setPicked(picked === node ? null : node)}
                onKeyDown={(event) => onKeyDown(event, node)}
              >
                {node}
              </button>
              {deltas && (
                <small className={styles.delta} data-heavy={Math.abs(delta) > 1 || undefined} aria-hidden>
                  {signed(delta)}
                </small>
              )}
              {turning && picked === node && (
                <span className={styles.turns} data-side={x - HALF < -width / 2 ? 'right' : x + HALF > width / 2 ? 'left' : undefined}>
                  <button type="button" onClick={() => onTurn({ key: node, turn: 'left' })} aria-label={`Повернуть ${node} влево`} title="Влево">
                    <LiveIcon icon={Undo2} size={19} />
                  </button>
                  <button type="button" onClick={() => onTurn({ key: node, turn: 'right' })} aria-label={`Повернуть ${node} вправо`} title="Вправо">
                    <LiveIcon icon={Redo2} size={19} />
                  </button>
                </span>
              )}
            </div>
          ))}

          {slots.map(({ id, at, left, right }) => (
            <div key={id} data-body={id} className={styles.spot} data-off={!shown || undefined}>
              <button
                type="button"
                className={styles.slot}
                disabled={!shown}
                aria-label={`Повесить ${key} ${left === undefined ? `левее ${right}` : right === undefined ? `правее ${left}` : `между ${left} и ${right}`}`}
                onClick={() => onHang(at)}
              >
                <span>{key}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <svg className={styles.ground} viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden>
        <path data-far d="M0 58C180 14 330 20 520 46S900 84 1200 26V120H0Z" />
        <path d="M0 74C240 40 420 66 640 76S1010 92 1200 62V120H0Z" />
      </svg>
      <div className={styles.keeper}>
        <span ref={hog} className={styles.hog}>
          <HogFigure size={small ? 20 : 25} />
        </span>
        <div className={styles.say} role="status" data-wrong={play.wrong || undefined} data-end={ending ? '' : undefined}>
          <span key={ending ? 'end' : play.say}>{ending || play.say}</span>
        </div>
      </div>
    </div>
  );
}

/** Поддерево вершины: чем оно выше, тем толще ветка */
function subtree({ tree }: Play, key: number) {
  let at: typeof tree | null = tree;
  while (at && at.key !== key) at = key < at.key ? at.left : at.right;
  return at;
}
