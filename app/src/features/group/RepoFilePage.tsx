import { ArrowLeft, Download, Folder, Printer } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { LazyMarkdown } from '../../components/markdown/LazyMarkdown';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { groupRawUrl } from '../../services/github';
import { useSyncReady } from '../../services/syncStore';
import { downloadUrl } from '../../lib/download';
import { quizPageToMarkdown } from '../../components/quiz/parseQuiz';
import { filePath, isHiddenPath, useGroupStore, type RepoFile } from './groupStore';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { List, rowClass } from '../../components/ui/List';
import { Section } from '../../components/ui/Section';
import { M3102_SUBJECTS, resolveSubjectFolder } from '../../data/m3102';
import { pluralize } from '../../lib/pluralize';
import { AudioPlayer } from './AudioPlayer';
import styles from './RepoFilePage.module.css';

const PdfViewer = lazy(() => import('../materials/PdfViewer').then((module) => ({ default: module.PdfViewer })));

const EXT_LABELS: Record<string, string> = {
  pdf: 'PDF',
  docx: 'DOC',
  doc: 'DOC',
  md: 'MD',
  html: 'WEB',
  htm: 'WEB',
  mp3: 'MP3',
  wav: 'WAV',
  djvu: 'DJVU',
  txt: 'TXT',
};

/** Записи, которые играют прямо на сайте (AudioPlayer) */
const AUDIO = new Set(['mp3', 'wav', 'm4a', 'ogg', 'opus', 'flac', 'aac']);

const extension = (name: string) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '');

/** Имя файла для людей: без подчёркиваний и расширения (формат стоит рядом), «Зорич В А» → «Зорич В. А.» */
export const fileTitle = (name: string) =>
  (EXT_LABELS[extension(name)] ? name.slice(0, name.lastIndexOf('.')) : name)
    .replace(/_/g, ' ')
    .replace(/(?<=\p{Ll} )(\p{Lu}) (\p{Lu})(?= |$)/gu, '$1. $2.');

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / 1_048_576).toFixed(1)} МБ`;
}

/** Папки и файлы, лежащие прямо внутри `folder` */
export function listFolder(files: RepoFile[], folder: string): { folders: string[]; files: RepoFile[] } {
  const prefix = folder ? `${folder}/` : '';
  const folders = new Set<string>();
  const direct: RepoFile[] = [];
  for (const file of files) {
    if (!file.path.startsWith(prefix) || isHiddenPath(file.path)) continue;
    const rest = file.path.slice(prefix.length);
    const slash = rest.indexOf('/');
    if (slash === -1) direct.push(file);
    else folders.add(rest.slice(0, slash));
  }
  return {
    folders: [...folders].sort((a, b) => a.localeCompare(b, 'ru')),
    files: direct.sort((a, b) => a.path.localeCompare(b.path, 'ru')),
  };
}

/** Папки репозитория с файлами группы и что в них лежит. Корень показываем только через вкладку «Файлы» */
const ROOTS: Record<string, string> = { Материалы: 'учебники и файлы', Лабораторные: 'лабораторные', 'Записи лекций': 'записи лекций' };

/**
 * Файлы группы — браузер по репозиторию RedstoneLord/itmo-m3102, как «Материалы» на их сайте:
 * разделы → предметы → файлы. PDF и .md открываются прямо здесь, остальное — скачать.
 */
export function RepoFilePage() {
  const splat = useParams()['*'] ?? '';
  const path = splat.replace(/\/$/, '');
  const files = useGroupStore((state) => state.files);
  const file = files.find((entry) => entry.path === path);

  if (file) return <FileView file={file} />;
  // Корня «Файлы группы» нет: папки открываются из вкладки «Файлы»
  const root = path.split('/')[0] ?? '';
  if (!ROOTS[root]) return <Navigate to="/materials?tab=files" replace />;
  return <FolderView files={files} folder={path} />;
}

function Breadcrumbs({ path }: { path: string }) {
  const parts = path ? path.split('/') : [];
  return (
    <nav className={styles.crumbs} aria-label="Путь">
      <Link to="/materials?tab=files">{parts[0] ?? 'Файлы'}</Link>
      {parts.slice(1).map((part, index) => (
        <span key={index}>
          {' / '}
          <Link to={filePath(parts.slice(0, index + 2).join('/'))}>{part}</Link>
        </span>
      ))}
    </nav>
  );
}

/** Вкладка «Файлы»: учебники, лабораторные и записи лекций по предметам. Файлов у предмета единицы, поэтому папки сразу раскрыты */
export function GroupFiles() {
  const files = useGroupStore((state) => state.files);
  const ready = useSyncReady();
  const roots = Object.entries(ROOTS).map(([root, kind]) => ({ root, kind, ...listFolder(files, root) }));
  const groups = roots
    .flatMap(({ root, kind, folders }) =>
      folders.map((name) => ({
        kind,
        folder: `${root}/${name}`,
        name: M3102_SUBJECTS.find((subject) => subject.id === resolveSubjectFolder(name))?.name ?? name,
      })),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const loose = roots.flatMap((root) => root.files);

  if (!groups.length && !loose.length)
    return ready || files.length ? <NoFiles loaded={files.length > 0} /> : <LinesSkeleton label="Загружаем файлы" />;
  return (
    <div className={styles.groups}>
      {groups.map(({ folder, kind, name }) => (
        <Section key={folder} title={name} meta={kind}>
          <FolderRows files={files} folder={folder} />
        </Section>
      ))}
      {loose.length > 0 && (
        <Section title="Остальное">
          <List tall>
            {loose.map((file) => (
              <FileRow key={file.path} file={file} />
            ))}
          </List>
        </Section>
      )}
    </div>
  );
}

const NoFiles = ({ loaded, description }: { loaded: boolean; description?: string }) => (
  <EmptyState
    title={!loaded ? 'Файлы ещё не загружены' : description ? 'Такой папки или файла нет' : 'Файлов пока нет'}
    description={loaded ? description : 'Они появятся после синхронизации с GitHub.'}
  />
);

/** Папка внутри предмета — своим экраном */
function FolderView({ files, folder }: { files: RepoFile[]; folder: string }) {
  const listing = listFolder(files, folder);
  const ready = useSyncReady();
  return (
    <>
      <Breadcrumbs path={folder} />
      {!ready && files.length === 0 ? (
        <LinesSkeleton label="Загружаем файлы" />
      ) : listing.folders.length === 0 && listing.files.length === 0 ? (
        <NoFiles
          loaded={files.length > 0}
          description="Возможно, файл переименовали или удалили. Нужный раздел — в крошках выше или во вкладке «Файлы»."
        />
      ) : (
        <FolderRows files={files} folder={folder} sheet />
      )}
    </>
  );
}

/** Папки и файлы внутри folder строками. sheet — список стоит на странице сам, без листа блока */
export function FolderRows({ files, folder, sheet = false }: { files: RepoFile[]; folder: string; sheet?: boolean }) {
  const inside = listFolder(files, folder);
  return (
    <List tall sheet={sheet}>
      {inside.folders.map((name) => (
        <li key={name} className={rowClass}>
          <Link className="ice-open" to={filePath(`${folder}/${name}`)}>
            <span className={styles.kind}>
              <LiveIcon icon={Folder} size={18} />
            </span>
            <span>
              <strong>{name}</strong>
            </span>
            <small>{pluralize(files.filter((file) => file.path.startsWith(`${folder}/${name}/`)).length, ['файл', 'файла', 'файлов'])}</small>
          </Link>
        </li>
      ))}
      {inside.files.map((file) => (
        <FileRow key={file.path} file={file} />
      ))}
    </List>
  );
}

function FileRow({ file }: { file: RepoFile }) {
  const name = file.path.slice(file.path.lastIndexOf('/') + 1);
  const ext = extension(name);
  const readable = ext === 'pdf' || ext === 'md' || AUDIO.has(ext);
  const body = (
    <>
      <span className={styles.kind}>{EXT_LABELS[ext] ?? 'Файл'}</span>
      <span className={styles.file}>
        <strong>{fileTitle(name)}</strong>
        <small>{formatSize(file.size)}</small>
      </span>
      <small>{AUDIO.has(ext) ? 'Слушать' : readable ? 'Читать' : 'Скачать'}</small>
    </>
  );
  return (
    <li className={rowClass}>
      {readable ? (
        <Link className="ice-open" to={filePath(file.path)}>
          {body}
        </Link>
      ) : (
        <a className="ice-open" href={groupRawUrl(file.path)} target="_blank" rel="noopener noreferrer" download>
          {body}
        </a>
      )}
    </li>
  );
}

function FileView({ file }: { file: RepoFile }) {
  const navigate = useNavigate();
  const name = file.path.slice(file.path.lastIndexOf('/') + 1);
  const ext = extension(name);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ext !== 'md') return undefined;
    // active: быстрый переход на другой файл не должен получить текст или ошибку предыдущего
    let active = true;
    setText(null);
    setError('');
    fetch(groupRawUrl(file.path))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((raw) => active && setText(quizPageToMarkdown(raw)))
      .catch((reason: Error) => active && setError(`Не удалось загрузить файл (${reason.message}).`));
    return () => {
      active = false;
    };
  }, [ext, file.path]);

  return (
    <div className={styles.view}>
      <Breadcrumbs path={file.path} />
      <div className={styles.viewbar}>
        <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Назад
        </Button>
        <span className={styles.viewname}>{name}</span>
        {ext === 'md' && (
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Печать / PDF
          </Button>
        )}
        <Button
          variant="secondary"
          icon={Download}
          onClick={() => downloadUrl(groupRawUrl(file.path), name).catch(() => window.open(groupRawUrl(file.path), '_blank', 'noopener'))}
        >
          Скачать
        </Button>
      </div>

      {ext === 'pdf' ? (
        <Suspense fallback={<LinesSkeleton />}>
          <PdfViewer file={groupRawUrl(file.path)} />
        </Suspense>
      ) : ext === 'md' ? (
        error ? (
          <p className={styles.state}>{error}</p>
        ) : text === null ? (
          <LinesSkeleton />
        ) : (
          <LazyMarkdown content={text} sourceRef={file.path} className={styles.prose} />
        )
      ) : AUDIO.has(ext) ? (
        <AudioPlayer src={groupRawUrl(file.path)} path={file.path} />
      ) : (
        <p className={styles.state}>Этот файл нельзя открыть в браузере — скачайте его.</p>
      )}
    </div>
  );
}
