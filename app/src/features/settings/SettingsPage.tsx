import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs, type TabItem } from '../../components/ui/Tabs';
import { ChangelogSettings } from '../changelog/ChangelogSettings';
import { useChangelogUnseen } from '../changelog/changelogStore';
import { AppearanceSettings } from './AppearanceSettings';
import { DataSettings } from './DataSettings';
import { EDITING_ENABLED } from './EditModeContext';
import { GeneralSettings } from './GeneralSettings';
import styles from './SettingsPage.module.css';

type SettingsTab = 'general' | 'appearance' | 'data' | 'changelog';

// «Общие» — даты семестра, их меняют только в react-app-dev; на сайте для просмотра вкладка была бы пустой
const TABS: TabItem<SettingsTab>[] = [
  ...(EDITING_ENABLED ? [{ value: 'general' as const, label: 'Общие' }] : []),
  { value: 'appearance', label: 'Оформление' },
  { value: 'data', label: 'Данные' },
  { value: 'changelog', label: 'Что нового' },
];

export function SettingsPage() {
  // ?tab=data — сразу нужная вкладка (поиск: «Скачать для работы без интернета»)
  const [params] = useSearchParams();
  const unseen = useChangelogUnseen();
  const [tab, setTab] = useState<SettingsTab>(() => TABS.find((item) => item.value === params.get('tab'))?.value ?? TABS[0]!.value);

  return (
    <>
      <PageHeader title="Настройки" />
      <div className={styles.page}>
        <Tabs
          label="Разделы настроек"
          items={TABS.map((item) => (item.value === 'changelog' && unseen ? { ...item, dot: true } : item))}
          value={tab}
          onChange={setTab}
        />
        <div role="tabpanel" className={styles.panel}>
          {tab === 'general' && <GeneralSettings />}
          {tab === 'appearance' && <AppearanceSettings />}
          {tab === 'data' && <DataSettings />}
          {tab === 'changelog' && <ChangelogSettings />}
        </div>
      </div>
    </>
  );
}
