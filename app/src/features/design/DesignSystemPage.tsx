import { lazy, Suspense, type ComponentType } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/ui/PageHeader';
import { Swap, useDirection } from '../../components/ui/Swap';
import { Tabs } from '../../components/ui/Tabs';
import styles from './DesignSystemPage.module.css';

const demo = (load: () => Promise<Record<string, ComponentType>>, name: string) => lazy(async () => ({ default: (await load())[name]! }));

/** Каждая вкладка — свой кусок: живая сцена, гора и схемы вместе весят больше, чем можно одной странице */
const TABS = [
  { value: 'look', label: 'Облик', Demo: demo(() => import('./LookDemo'), 'LookDemo') },
  { value: 'base', label: 'Основа', Demo: demo(() => import('./FoundationsDemo'), 'FoundationsDemo') },
  { value: 'parts', label: 'Компоненты', Demo: demo(() => import('./PartsDemo'), 'PartsDemo') },
  { value: 'motion', label: 'Движение', Demo: demo(() => import('./MotionDemo'), 'MotionDemo') },
  { value: 'site', label: 'Сайт группы', Demo: demo(() => import('./SiteDemo'), 'SiteDemo') },
  { value: 'notes', label: 'Конспекты', Demo: demo(() => import('./ContentDemo'), 'ContentDemo') },
];

/** Служебная страница: из чего собран сайт. Вкладка — в адресе (?tab=motion), чтобы на неё можно было сослаться */
export function DesignSystemPage() {
  const [params, setParams] = useSearchParams();
  const at = Math.max(
    0,
    TABS.findIndex(({ value }) => value === params.get('tab')),
  );
  const { value, Demo } = TABS[at]!;
  const direction = useDirection(at);

  return (
    <>
      <PageHeader title="Дизайн-система М3102" subtitle="Всё, из чего собран сайт группы: можно потрогать и сразу увидеть в своих цветах." />
      <Tabs
        label="Разделы дизайн-системы"
        items={TABS.map(({ value, label }) => ({ value, label }))}
        value={value}
        onChange={(tab) => setParams(tab === TABS[0]!.value ? {} : { tab }, { replace: true })}
      />
      <Swap id={value} direction={direction}>
        <div className={styles.sections}>
          <Suspense fallback={<div className={styles.loading} />}>
            <Demo />
          </Suspense>
        </div>
      </Swap>
    </>
  );
}
