import { Download, RefreshCw, Trash, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button, buttonClass } from '../../components/ui/Button';
import { GithubMark } from '../../components/ui/GithubMark';
import { Modal } from '../../components/ui/Modal';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { cn } from '../../lib/cn';
import { useSyncStamp, useSyncStore } from '../../services/syncStore';
import { getToken, saveToken } from '../../services/github';
import { TokenFields, type TokenValue } from '../group/TokenFields';
import { EDITING_ENABLED } from './EditModeContext';
import { OfflineSettings } from './OfflineSettings';
import { SettingsGroup, SettingsRow } from './SettingsRow';
import styles from './DataSettings.module.css';
import { saveBlob } from '../../lib/download';
import {
  applyBackup,
  collectBackup,
  describeBackup,
  isBackupKey,
  isBackupStale,
  markBackupNow,
  parseBackup,
  readLastBackup,
  type BackupFile,
} from './backup';

/** Сайт и данные группы лежат в одном репозитории: вторая ссылка ведёт прямо к коду приложения */
const GITHUB_LINKS = [
  { label: 'Репозиторий группы', href: 'https://github.com/RedstoneLord/itmo-m3102' },
  { label: 'Код приложения', href: 'https://github.com/RedstoneLord/itmo-m3102/tree/master/app' },
];

/** Личные данные браузера: всё, кроме настроек интерфейса и кеша, который скачается заново (список — backup.ts) */
function dataKeys(): string[] {
  return Object.keys(localStorage).filter(isBackupKey);
}

/** Резервная копия личных данных (видна всем), синхронизация с репозиторием группы, работа без сети и сброс данных. */
export function DataSettings() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const syncStatus = useSyncStore((state) => state.status);
  const syncResult = useSyncStore((state) => (state.status === 'done' ? state.summary : null));
  const syncError = useSyncStore((state) => (state.status === 'error' ? state.error : ''));
  const runSync = useSyncStore((state) => state.run);
  const syncing = syncStatus === 'syncing';
  const stamp = useSyncStamp();
  const [token, setToken] = useState<TokenValue>({ token: '', remember: true });
  const [tokenSaved, setTokenSaved] = useState(() => Boolean(getToken()));

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Сбрасываем значение сразу — иначе повторный выбор того же файла не вызовет onChange
    event.target.value = '';
    if (!file) return;
    try {
      setPending(parseBackup(await file.text()));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Не удалось прочитать файл.');
    }
  }

  function downloadBackup() {
    const backup = collectBackup();
    saveBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), `m3102-backup-${backup.exportedAt.slice(0, 10)}.json`);
    markBackupNow();
    setLastBackup(readLastBackup());
  }

  function restoreBackup() {
    if (!pending) return;
    try {
      applyBackup(pending);
    } catch (error) {
      setPending(null);
      setImportError(error instanceof Error ? error.message : 'Не удалось восстановить копию.');
      return;
    }
    window.location.reload();
  }

  function handleReset() {
    for (const key of dataKeys()) localStorage.removeItem(key);
    window.location.reload();
  }

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <SettingsGroup title="Ваши данные">
          <SettingsRow
            wide
            label={lastBackup === null ? 'Копии ещё не было.' : `Копия от ${new Date(lastBackup).toLocaleDateString('ru-RU', DATE_FORMAT)}`}
            description={`Учебный план, заметки, отметки и результаты тестов лежат только в этом браузере. Копия переносит их на другое устройство одним файлом.${lastBackup !== null && isBackupStale(lastBackup) ? ' Эта уже старая — скачайте новую.' : ''}`}
          >
            <Button variant="primary" icon={Download} onClick={downloadBackup}>
              Скачать копию
            </Button>
            <Button
              variant="secondary"
              icon={Upload}
              onClick={() => {
                setImportError('');
                fileInputRef.current?.click();
              }}
            >
              Восстановить из файла
            </Button>
            <input ref={fileInputRef} type="file" accept="application/json" className="sr-only" onChange={handleFileSelected} />
          </SettingsRow>
          {importError && (
            <p data-part className={styles.error}>
              {importError}
            </p>
          )}

          {/* Сброс — для того, кто правит данные: только в сборке с редактированием (react-app-dev) */}
          {EDITING_ENABLED && (
            <SettingsRow label="Сбросить данные" description="Удалит задачи, заметки и правки. Тема и режим редактирования останутся.">
              <Button variant="danger" icon={Trash} onClick={() => setConfirmingReset(true)}>
                Сбросить
              </Button>
            </SettingsRow>
          )}
        </SettingsGroup>

        <SettingsGroup title="Данные группы">
          <SettingsRow label={stamp ?? 'Ещё не загружены'} description="Конспекты, файлы, дедлайны и ДЗ. Обновляются сами, когда открываете сайт.">
            <Button variant="secondary" onClick={runSync} disabled={syncing}>
              <LiveIcon icon={RefreshCw} size={14} className={cn(syncing && styles.spinning)} />
              {syncing ? 'Обновляем…' : 'Обновить'}
            </Button>
          </SettingsRow>
          {syncError && (
            <p data-part className={styles.error}>
              {syncError}
            </p>
          )}
          {syncResult && (
            <dl data-part className={styles.result}>
              {(
                [
                  ['Конспекты', syncResult.group],
                  ['Материалы', syncResult.materials],
                  ['Описания курсов', syncResult.subjectInfo],
                  ['Дедлайны', syncResult.deadlines],
                  ['Домашние задания', syncResult.homework],
                  ['Ссылки', syncResult.links],
                ] as const
              ).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {EDITING_ENABLED && (
            <SettingsRow
              wide
              label="Токен GitHub"
              description={
                tokenSaved
                  ? 'Сохранён: можно публиковать ДЗ и мемы, лимита 60 запросов в час нет.'
                  : 'Нужен, чтобы публиковать ДЗ и мемы для всей группы. Заодно снимает лимит 60 запросов в час.'
              }
            >
              <div className={styles.token}>
                <TokenFields value={token} onChange={setToken} />
              </div>
              <Button
                variant="secondary"
                disabled={!token.token.trim()}
                onClick={() => {
                  saveToken(token.token, token.remember);
                  setToken({ token: '', remember: token.remember });
                  setTokenSaved(true);
                }}
              >
                Сохранить токен
              </Button>
            </SettingsRow>
          )}

          <SettingsRow label="GitHub" description="Откуда всё это берётся.">
            {GITHUB_LINKS.map((link) => (
              <a key={link.href} className={buttonClass('secondary', 'sm')} href={link.href} target="_blank" rel="noreferrer">
                <GithubMark size={14} />
                {link.label}
              </a>
            ))}
          </SettingsRow>
        </SettingsGroup>
      </div>

      <OfflineSettings />

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Восстановить из копии?"
        description={pending ? restoreNote(pending) : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Отмена
            </Button>
            <Button variant="primary" onClick={restoreBackup}>
              Восстановить
            </Button>
          </>
        }
      >
        {null}
      </Modal>

      <Modal
        open={confirmingReset}
        onClose={() => setConfirmingReset(false)}
        title="Сбросить все данные?"
        description="Будут удалены задачи, заметки, события и ручные правки. Расписание и контент группы загрузятся заново."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
              Отмена
            </Button>
            <Button variant="danger" onClick={handleReset}>
              Сбросить
            </Button>
          </>
        }
      >
        {null}
      </Modal>
    </div>
  );
}

const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

function restoreNote(file: BackupFile): string {
  const date = file.exportedAt ? new Date(file.exportedAt).toLocaleDateString('ru-RU', DATE_FORMAT) : 'без даты';
  const what = describeBackup(file);
  return `Копия от ${date}${what ? `: ${what}` : ''}. Личные данные на этом устройстве будут заменены ими; тема, стиль и общие данные группы не изменятся.`;
}
