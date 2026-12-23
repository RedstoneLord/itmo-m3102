import { Checkbox } from '../../components/ui/Checkbox';
import { Dropdown, type DropdownOption } from '../../components/ui/Dropdown';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { readEdge, readNode, updateEdge, updateNode } from './diagramEdits';
import styles from './DiagramEditorPage.module.css';

export type Selection = { node: string } | { edge: number } | { shape: number } | null;

const COLORS: DropdownOption[] = [
  { value: '', label: 'Как обычно' },
  { value: 'red', label: 'Красный' },
  { value: 'orange', label: 'Оранжевый' },
  { value: 'green', label: 'Зелёный' },
  { value: 'blue', label: 'Синий' },
  { value: 'purple', label: 'Фиолетовый' },
  { value: 'gray', label: 'Серый' },
];
const SHAPES: DropdownOption[] = [
  { value: 'box', label: 'Прямоугольник' },
  { value: 'round', label: 'Скруглённый' },
  { value: 'diamond', label: 'Ромб (условие)' },
  { value: 'circle', label: 'Круг' },
  { value: 'db', label: 'База данных' },
  { value: 'note', label: 'Заметка' },
];

interface DiagramInspectorProps {
  lang: string;
  source: string;
  selection: Selection;
  onChange: (source: string) => void;
}

/**
 * Свойства выбранного на холсте: подпись, цвет, форма вершины; вес, цвет, пунктир и направление ребра.
 * Каждое изменение — правка строки исходного текста (diagramEdits.ts), её видно в поле «Исходный текст» и в конспекте.
 */
export function DiagramInspector({ lang, source, selection, onChange }: DiagramInspectorProps) {
  const graphLike = lang === 'graph' || lang === 'diagram';

  if (graphLike && selection && 'node' in selection) {
    const kind = lang as 'graph' | 'diagram';
    const node = readNode(source, kind, selection.node);
    const apply = (change: Partial<{ label: string; color: string; shape: string }>) =>
      onChange(updateNode(source, kind, selection.node, { label: node.label, color: node.color, shape: node.shape, ...change }));
    return (
      <section className={styles.inspector} aria-label="Свойства вершины">
        <p className={styles.inspectorHead}>
          {lang === 'graph' ? 'Вершина' : 'Блок'} {selection.node}
        </p>
        <Field label="Подпись">
          {/* key: другая вершина — новое поле со своим значением */}
          <Input
            key={`${selection.node}:${node.label}`}
            defaultValue={node.label}
            onBlur={(event) => event.target.value !== node.label && apply({ label: event.target.value })}
          />
        </Field>
        {kind === 'diagram' ? (
          <Field label="Форма">
            <Dropdown aria-label="Форма" value={node.shape ?? ''} options={SHAPES} onChange={(value) => apply({ shape: value })} />
          </Field>
        ) : (
          <Field label="Цвет">
            <Dropdown aria-label="Цвет" value={node.color ?? ''} options={COLORS} onChange={(value) => apply({ color: value || undefined })} />
          </Field>
        )}
      </section>
    );
  }

  if (graphLike && selection && 'edge' in selection) {
    const edge = readEdge(source, selection.edge);
    if (!edge) return null;
    const apply = (change: Partial<{ label: string; color?: string; dashed: boolean; directed: boolean }>) =>
      onChange(
        updateEdge(source, selection.edge, { label: edge.label, color: edge.color, dashed: edge.dashed, directed: edge.arrow !== '--', ...change }),
      );
    return (
      <section className={styles.inspector} aria-label="Свойства ребра">
        <p className={styles.inspectorHead}>
          Ребро {edge.from} → {edge.to}
        </p>
        <Field label="Вес / подпись">
          <Input
            key={`${selection.edge}:${edge.label}`}
            defaultValue={edge.label}
            onBlur={(event) => event.target.value !== edge.label && apply({ label: event.target.value })}
          />
        </Field>
        <Field label="Цвет">
          <Dropdown aria-label="Цвет" value={edge.color ?? ''} options={COLORS} onChange={(value) => apply({ color: value || undefined })} />
        </Field>
        <Checkbox label="Со стрелкой" checked={edge.arrow !== '--'} onChange={(event) => apply({ directed: event.target.checked })} />
        <Checkbox label="Пунктир" checked={edge.dashed} onChange={(event) => apply({ dashed: event.target.checked })} />
      </section>
    );
  }

  const hint =
    lang === 'graph' || lang === 'diagram'
      ? 'Нажмите на вершину или ребро, чтобы изменить подпись и цвет.'
      : lang === 'canvas'
        ? '«Добавить» ставит новый прямоугольник там, где нажмёте.'
        : 'Меняйте исходный текст — картинка обновится сразу.';
  return <p className={styles.inspectorHint}>{hint}</p>;
}
