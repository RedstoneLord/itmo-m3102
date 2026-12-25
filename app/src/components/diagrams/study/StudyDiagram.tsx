import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronFirst,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import { memo, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../../lib/cn';
import { LiveIcon } from '../../ice/LiveIcon';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';
import controls from '../Controls.module.css';
import { geometryObjects, type GeometryModel } from './geometry';
import type { MatrixModel } from './matrix';
import { mountStudyDiagram, printStudySvg, studyStage, type StudyModel } from './player';
import './study.css';
import styles from './StudyDiagram.module.css';

/**
 * Матрица по шагам и 3D-сцена. Считает и рисует их mountStudyDiagram — общий с классической версией; он находит кнопки по
 * data-study-action. Здесь только вид: кнопки набора Ice вместо кнопок классики.
 */
export function StudyDiagram({ model }: { model: StudyModel }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => mountStudyDiagram(host.current!, model), [model]);

  return (
    <div ref={host} className={cn('study-diagram', styles.study)} data-study-kind={model.kind}>
      <div className="study-live" data-pdf-hide>
        <Stage model={model} />
        {model.kind === 'geometry3d' ? <SceneControls model={model} /> : model.frames.length > 1 && <MatrixControls model={model} />}
      </div>
      <div className="study-print" data-export-frame dangerouslySetInnerHTML={{ __html: printStudySvg(model) }} />
    </div>
  );
}

/** memo: кадры сюда вставляет mountStudyDiagram, и лишняя перерисовка вернула бы первый */
const Stage = memo(function Stage({ model }: { model: StudyModel }) {
  const { name, image } = studyStage(model);
  return (
    <div
      className="study-stage"
      data-study-stage
      data-ice-fade={model.kind === 'matrix' ? '' : undefined}
      tabIndex={0}
      role="group"
      aria-label={name}
      dangerouslySetInnerHTML={{ __html: image }}
    />
  );
});

function MatrixControls({ model }: { model: MatrixModel }) {
  return (
    <div className={cn(controls.controls, styles.steps)} data-study-controls role="group" aria-label="Шаги матрицы">
      <div className={controls.line}>
        <input type="range" className="ice-range" min={0} max={model.frames.length - 1} defaultValue={0} aria-label="Шаг" data-study-step />
        <span className={controls.count} data-study-count aria-hidden />
      </div>
      <div className={controls.buttons}>
        <Action action="first" label="С начала" icon={ChevronFirst} quiet />
        <Button size="sm" data-study-action="previous" icon={ChevronLeft}>
          Назад
        </Button>
        <Button size="sm" data-study-action="next">
          <span>Далее</span>
          <LiveIcon icon={ChevronRight} size={14} />
        </Button>
      </div>
      {/* Что за преобразование, подписано под самой матрицей — словами отсюда его слышит скринридер */}
      <output className="ice-sr" data-study-status aria-live="polite" />
    </div>
  );
}

type Panel = 'view' | 'objects';

function SceneControls({ model }: { model: GeometryModel }) {
  const id = useId();
  const [open, setOpen] = useState<Panel | null>(null);
  const [plane, setPlane] = useState(true);
  const toggle = (panel: Panel, text: string) => (
    <Button
      variant="ghost"
      size="sm"
      className={styles.toggle}
      aria-expanded={open === panel}
      aria-controls={`${id}-${panel}`}
      onClick={() => setOpen((current) => (current === panel ? null : panel))}
    >
      <span>{text}</span>
      <ChevronDown size={14} strokeWidth={1.75} className={styles.chevron} aria-hidden />
    </Button>
  );

  return (
    <div className={styles.scene} data-study-controls role="group" aria-label="Вид 3D-сцены">
      <div className={styles.bar}>
        <span className="ice-group">
          <Action action="zoom-out" label="Отдалить сцену" icon={Minus} />
          <Action action="zoom-in" label="Приблизить сцену" icon={Plus} />
          {/* Сброс возвращает и плоскость: галочка живёт здесь, саму плоскость рисует mountStudyDiagram */}
          <Action action="reset" label="Сбросить вид" icon={RotateCcw} onClick={() => setPlane(true)} />
        </span>
        {toggle('view', 'Вид сцены')}
        {toggle('objects', 'Координаты')}
      </div>

      {/* Панель прячется, а не убирается: кнопки и галочку в ней mountStudyDiagram ищет один раз */}
      <div id={`${id}-view`} className={styles.panel} hidden={open !== 'view'}>
        <span className="ice-group">
          <Action action="left" label="Повернуть влево" icon={ArrowLeft} />
          <Action action="right" label="Повернуть вправо" icon={ArrowRight} />
          <Action action="up" label="Повернуть вверх" icon={ArrowUp} />
          <Action action="down" label="Повернуть вниз" icon={ArrowDown} />
        </span>
        <span className="ice-group">
          <Action action="x" label="Вид вдоль оси x" text="YZ" />
          <Action action="y" label="Вид вдоль оси y" text="XZ" />
          <Action action="z" label="Вид вдоль оси z" text="XY" />
        </span>
        {model.shapes.some((shape) => shape.type === 'plane') && (
          <Checkbox label="Плоскость" checked={plane} onChange={(event) => setPlane(event.target.checked)} data-study-plane />
        )}
      </div>

      <ul id={`${id}-objects`} className={styles.objects} hidden={open !== 'objects'}>
        {geometryObjects(model).map(({ name, description, color }, index) => (
          <li key={index}>
            <i style={{ background: `var(--study-${color})` }} aria-hidden />
            <strong>{name}</strong>
            <span>{description}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ActionProps {
  action: string;
  label: string;
  icon?: LucideIcon;
  /** Вместо иконки — короткая подпись: «XY» */
  text?: string;
  quiet?: boolean;
  onClick?: () => void;
}

function Action({ action, label, icon, text, quiet = false, onClick }: ActionProps) {
  return (
    <Button
      variant={quiet ? 'ghost' : 'secondary'}
      size="sm"
      className={cn(icon && 'ice-square')}
      data-study-action={action}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {icon ? <LiveIcon icon={icon} size={14} /> : text}
    </Button>
  );
}
