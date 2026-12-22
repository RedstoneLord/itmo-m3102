import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { rowClass } from '../../components/ui/List';
import { Modal } from '../../components/ui/Modal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Select } from '../../components/ui/Select';
import { cn } from '../../lib/cn';
import { useSettingsStore, type Density } from '../settings/settingsStore';
import { HOME_VIEWS, VIEW_BLOCKS, type HomeView } from './homeViews';
import { arrangeBlocks, HOME_BLOCKS, moveBlock, START_PAGES, type HomeBlockId } from './homeLayout';
import styles from './HomeCustomizeDialog.module.css';

/**
 * «Настроить главную»: какие блоки видно и в каком порядке, плотность интерфейса и что открывается при запуске.
 * Одному нужно расписание сверху, другому — дедлайны и подготовка к экзаменам. Хранится в этом браузере.
 */
export function HomeCustomizeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { homeOrder, homeHidden, homeView, startPage, density, setAppearance } = useSettingsStore();
  // Вид показывает часть блоков сам — двигать и прятать их негде
  const all = arrangeBlocks(homeOrder);
  const order = all.filter((id) => !VIEW_BLOCKS[homeView].includes(id));
  const hidden = new Set(homeHidden);
  // Сдвиг — среди видимых в списке: блоки, которые показывает сам вид, остаются на своих местах
  const moveShown = (id: HomeBlockId, step: -1 | 1) => {
    const moved = moveBlock(order, id, step);
    return all.map((item) => (order.includes(item) ? moved[order.indexOf(item)]! : item));
  };
  const label = (id: HomeBlockId) => HOME_BLOCKS.find((block) => block.id === id)!.label;

  const toggle = (id: HomeBlockId) => setAppearance({ homeHidden: hidden.has(id) ? homeHidden.filter((item) => item !== id) : [...homeHidden, id] });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Настроить главную"
      description="Вид, порядок и видимость блоков, плотность и стартовая страница — только в этом браузере."
      footer={
        <>
          <Button
            variant="ghost"
            icon={RotateCcw}
            onClick={() => setAppearance({ homeOrder: [], homeHidden: [], homeView: 'road', startPage: '/today', density: 'comfortable' })}
          >
            Как было
          </Button>
          <Button variant="primary" onClick={onClose}>
            Готово
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <Field label="Вид">
          <SegmentedControl<HomeView>
            label="Вид главной"
            options={HOME_VIEWS.map((view) => ({ value: view.id, label: view.label }))}
            value={homeView}
            onChange={(value) => setAppearance({ homeView: value })}
          />
        </Field>

        <ol className="ice-list" aria-label="Блоки главной">
          {order.map((id, index) => (
            <li key={id} className={cn(rowClass, styles.block, hidden.has(id) && styles.off)}>
              <Checkbox className={styles.check} label={label(id)} checked={!hidden.has(id)} onChange={() => toggle(id)} />
              <IconButton
                icon={ArrowUp}
                label={`${label(id)} — выше`}
                disabled={index === 0}
                onClick={() => setAppearance({ homeOrder: moveShown(id, -1) })}
              />
              <IconButton
                icon={ArrowDown}
                label={`${label(id)} — ниже`}
                disabled={index === order.length - 1}
                onClick={() => setAppearance({ homeOrder: moveShown(id, 1) })}
              />
            </li>
          ))}
        </ol>

        <Field label="Плотность">
          <SegmentedControl<Density>
            label="Плотность интерфейса"
            options={[
              { value: 'comfortable', label: 'Просторно' },
              { value: 'compact', label: 'Компактно' },
            ]}
            value={density}
            onChange={(value) => setAppearance({ density: value })}
          />
        </Field>

        <Field label="Открывать при запуске" htmlFor="start-page">
          <Select
            id="start-page"
            aria-label="Открывать при запуске"
            value={startPage}
            onChange={(event) => setAppearance({ startPage: event.target.value })}
          >
            {START_PAGES.map((page) => (
              <option key={page.value} value={page.value}>
                {page.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}
