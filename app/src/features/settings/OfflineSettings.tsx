import { CloudDownload, Trash } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { pluralize } from '../../lib/pluralize';
import { offlineFiles, offlineFolder, offlinePlan, useOfflineStore } from '../../services/offline';
import { Checkbox } from '../../components/ui/Checkbox';
import { useGroupStore } from '../group/groupStore';
import { SettingsGroup, SettingsRow, SettingsSwitch } from './SettingsRow';
import styles from './DataSettings.module.css';

const FILE_FORMS: [string, string, string] = ['файл', 'файла', 'файлов'];

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toLocaleString('ru-RU', { maximumFractionDigits: bytes < 10 * 1024 * 1024 ? 1 : 0 })}\u00a0МБ`;

/** Сколько места занято и доступно сайту — меняется после скачивания и очистки */
function useStorageEstimate(deps: unknown) {
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => {
    void navigator.storage
      ?.estimate?.()
      .then(({ usage = 0, quota = 0 }) => setEstimate({ usage, quota }))
      .catch(() => undefined);
  }, [deps]);
  return estimate;
}

/** «Работа без интернета»: всё нужное для конспектов — на устройство одной кнопкой, как на сайте группы */
export function OfflineSettings() {
  const files = useGroupStore((state) => state.files);
  const { saved, auto, skip, status, progress, error, setAuto, download, clear } = useOfflineStore();
  const savedCount = Object.keys(saved).length;
  const plan = offlinePlan(files, saved, skip);
  const savedBytes = plan.wanted.filter((file) => saved[file.path]).reduce((sum, file) => sum + file.size, 0);
  const missingBytes = plan.missing.reduce((sum, file) => sum + file.size, 0);
  const estimate = useStorageEstimate(savedCount + status);
  const running = status === 'running';
  const upToDate = savedCount > 0 && plan.missing.length === 0 && plan.stale.length === 0;

  const state = running
    ? `Скачано ${progress?.files ?? 0} из ${pluralize(progress?.totalFiles ?? 0, FILE_FORMS)}`
    : files.length === 0
      ? 'Сначала обновите данные группы — так сайт узнает, какие есть файлы'
      : savedCount === 0
        ? 'Файлы ещё не скачаны'
        : upToDate
          ? 'Всё скачано'
          : `Есть новое: ${pluralize(plan.missing.length, FILE_FORMS)}`;
  const amount = running
    ? `${mb(progress?.bytes ?? 0)} из ${mb(progress?.totalBytes ?? 0)}`
    : savedCount > 0
      ? `${pluralize(savedCount, FILE_FORMS)}, ${mb(savedBytes)}${upToDate ? '' : ` · докачать ${mb(missingBytes)}`}`
      : files.length > 0
        ? `${pluralize(plan.missing.length, FILE_FORMS)}, ${mb(missingBytes)}`
        : '';

  return (
    <SettingsGroup title="Без интернета">
      <SettingsRow label={state} description={amount}>
        {savedCount > 0 && !running && (
          <Button variant="ghost" icon={Trash} onClick={() => void clear()}>
            Очистить
          </Button>
        )}
        {!(upToDate && !running) && (
          <Button
            variant={savedCount > 0 ? 'secondary' : 'primary'}
            icon={CloudDownload}
            disabled={running || files.length === 0}
            onClick={() => void download()}
          >
            {running ? 'Скачивание…' : savedCount > 0 ? 'Обновить' : 'Скачать'}
          </Button>
        )}
      </SettingsRow>

      {running && progress && (
        <div data-part>
          <progress
            className={styles.progress}
            value={progress.bytes}
            max={progress.totalBytes || 1}
            aria-label="Скачивание для работы без интернета"
          />
        </div>
      )}
      {error && (
        <p data-part className={styles.error}>
          {error}
        </p>
      )}

      <SettingsSwitch label="Обновлять автоматически" description="Новые и изменённые файлы докачаются сами." checked={auto} onChange={setAuto} />

      {files.length > 0 && <OfflineFolders />}

      <p className={styles.note}>
        Скачиваются PDF, картинки, учебники и лабораторные. Тексты конспектов, расписание и ДЗ сохраняются и так, аудио, docx и djvu — нет.
        {estimate && estimate.quota > 0 && ` На устройстве занято ${mb(estimate.usage)} из ${mb(estimate.quota)}.`}
      </p>
    </SettingsGroup>
  );
}

/**
 * Какие папки держать на устройстве: предмет конспектов, учебники, лабораторные — у каждой размер и состояние
 * («скачано», «есть новое»). Выключенную папку следующее «Обновить» удалит с устройства.
 */
function OfflineFolders() {
  const files = useGroupStore((state) => state.files);
  const { saved, skip, status, toggleFolder } = useOfflineStore();
  const all = offlineFiles(files);
  const folders = [...new Set(all.map((file) => offlineFolder(file.path)))];
  return (
    <details className={styles.folders} open={innerWidth >= 1280 || undefined}>
      <summary>
        Что скачивать
        <span>{folders.length - skip.length === folders.length ? 'всё' : `${folders.length - skip.length} из ${folders.length}`}</span>
      </summary>
      <ul>
        {folders.map((folder) => {
          const inside = all.filter((file) => offlineFolder(file.path) === folder);
          const bytes = inside.reduce((sum, file) => sum + file.size, 0);
          const done = inside.filter((file) => saved[file.path] !== undefined && (file.sha === undefined || saved[file.path] === file.sha)).length;
          const state = skip.includes(folder) ? '' : done === inside.length ? 'скачано' : done > 0 ? 'есть новое' : '';
          return (
            <li key={folder}>
              <Checkbox
                label={folder.replace('/', ' · ').replace(/_/g, ' ')}
                checked={!skip.includes(folder)}
                disabled={status === 'running'}
                onChange={() => toggleFolder(folder)}
              />
              <span>
                {state && `${state} · `}
                {mb(bytes)}
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
