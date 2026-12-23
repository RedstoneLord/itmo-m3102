import { BookOpen, ClipboardList, ExternalLink, FolderOpen, Globe, Link2, Search, Table2, type LucideIcon } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { buttonLook } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GithubMark } from '../../components/ui/GithubMark';
import { Input } from '../../components/ui/Input';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { List, rowClass } from '../../components/ui/List';
import { PageHeader } from '../../components/ui/PageHeader';
import { TelegramMark } from '../../components/ui/TelegramMark';
import { resolveSubjectFolder } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { repoEditUrl } from '../../services/github';
import { useSyncReady } from '../../services/syncStore';
import { useEditMode } from '../settings/EditModeContext';
import { SubjectDrawing } from '../subjects/SubjectDrawing';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { useGroupStore, type GroupLink } from './groupStore';
import styles from './LinksPage.module.css';

const lucide =
  (Icon: LucideIcon) =>
  ({ size }: { size: number }) => <LiveIcon icon={Icon} size={size} />;

type KindIcon = (props: { size: number }) => ReactNode;

const KINDS: [RegExp, string, KindIcon][] = [
  [/forms\.gle|docs\.google\.com\/forms/, 'Форма', lucide(ClipboardList)],
  [/docs\.google\.com\/spreadsheets/, 'Таблица', lucide(Table2)],
  [/disk\.yandex|yadi\.sk|drive\.google/, 'Диск', lucide(FolderOpen)],
  [/yonote/, 'Yonote', lucide(BookOpen)],
  [/t\.me/, 'Telegram', ({ size }) => <TelegramMark size={size} />],
  [/github\.io/, 'Сайт', lucide(Globe)],
  [/github\.com/, 'GitHub', ({ size }) => <GithubMark size={size} />],
];

/** Тип ссылки — явный kind из links.json или по адресу, как на сайте группы; значок — по типу */
export function linkKind(link: { url: string; kind?: string }): { label: string; Icon: KindIcon } {
  const byUrl = KINDS.find(([pattern]) => pattern.test(link.url));
  const byLabel = link.kind ? KINDS.find(([, label]) => label.toLowerCase() === link.kind?.toLowerCase()) : undefined;
  const hit = byLabel ?? byUrl;
  return { label: link.kind || hit?.[1] || 'Ссылка', Icon: hit?.[2] ?? lucide(Link2) };
}

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** Пока ссылок столько, они все на одном экране, и поиск только отодвигал бы их вниз */
const ALL_AT_ONCE = 14;
/** Больше колонок рядом не помещается — ссылки встают друг под другом, как на телефоне */
const MAX_COLUMNS = 4;

/** Полезные ссылки группы (data/links.json): строка — предмет, колонка — зачем туда идти (сдать, почитать, посмотреть баллы). */
export function LinksPage({ embedded = false }: { embedded?: boolean }) {
  const links = useGroupStore((state) => state.links);
  const subjects = useSubjectsStore((state) => state.subjects);
  const ready = useSyncReady();
  const { isEditMode } = useEditMode();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const visible = links.filter((link) =>
    `${link.title} ${link.description} ${link.subject} ${link.group} ${linkKind(link).label} ${host(link.url)}`.toLowerCase().includes(q),
  );
  const groups = [...new Set(visible.map((link) => link.group))];
  const subjectOf = (link: GroupLink) => subjects.find((subject) => subject.id === resolveSubjectFolder(link.subject))?.id ?? '';
  // Предметы — в их порядке; ссылка без предмета (или с неизвестным) — в «Общее» в конце
  const rows = [...subjects.map(({ id, name }) => ({ id, name })), { id: '', name: 'Общее' }]
    .map((row) => ({ ...row, links: visible.filter((link) => subjectOf(link) === row.id) }))
    .filter((row) => row.links.length > 0);

  const addButton = isEditMode && (
    <a {...buttonLook('primary', 'md')} href={repoEditUrl('data/links.json')} target="_blank" rel="noopener noreferrer">
      <LiveIcon icon={ExternalLink} size={14} />
      Добавить ссылку
    </a>
  );

  return (
    <>
      {!embedded && <PageHeader title="Полезные ссылки" subtitle="Формы сдачи, чужие конспекты и курсы из чатов группы." actions={addButton} />}
      {(links.length > ALL_AT_ONCE || (embedded && addButton)) && (
        <div className={styles.toolbar}>
          {links.length > ALL_AT_ONCE && (
            <Input
              icon={Search}
              type="search"
              placeholder="Поиск по ссылкам"
              aria-label="Поиск по ссылкам"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          {embedded && addButton}
        </div>
      )}

      {!ready ? (
        <LinesSkeleton label="Загружаем ссылки" />
      ) : links.length === 0 ? (
        <EmptyState title="Ссылок пока нет" description="Они появятся после синхронизации с GitHub." />
      ) : rows.length === 0 ? (
        <EmptyState icon={Search} title="Ничего не найдено" description="Попробуйте другое слово." />
      ) : (
        <ul
          className={cn('ice-list', styles.board)}
          data-sheet
          data-columns={groups.length <= MAX_COLUMNS || undefined}
          style={{ '--columns': groups.length } as CSSProperties}
        >
          <li className={styles.heads} aria-hidden>
            {groups.map((group) => (
              <span key={group}>{group}</span>
            ))}
          </li>
          {rows.map(({ id, name, links: inside }) => (
            <li key={id} className={styles.row}>
              <SubjectDrawing subjectId={id} name={name} className={styles.drawing} />
              <h2>{id ? <Link to={`/materials?s=${id}`}>{name}</Link> : name}</h2>
              {groups.map((group, at) => {
                const here = inside.filter((link) => link.group === group);
                return (
                  here.length > 0 && (
                    <div key={group} className={styles.cell} style={{ '--at': at + 3 } as CSSProperties}>
                      <ul className="ice-list" data-tall aria-label={group}>
                        {here.map((link) => (
                          <li key={link.url + link.title} className="ice-row">
                            <LinkOpen link={link} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                );
              })}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function LinkOpen({ link, children }: { link: GroupLink; children?: ReactNode }) {
  const { Icon } = linkKind(link);
  return (
    <a className={cn('ice-open', styles.link)} href={link.url} target="_blank" rel="noopener noreferrer">
      <div className={styles.kind} aria-hidden>
        <Icon size={18} />
      </div>
      <span>
        <strong>{link.title}</strong>
        {link.description && <small>{link.description}</small>}
      </span>
      {children}
    </a>
  );
}

/** Ссылки строками — у самого предмета: что это, а справа тип и сайт. sheet — список стоит на странице сам, без листа блока */
export function LinkRows({ links, sheet = false }: { links: GroupLink[]; sheet?: boolean }) {
  return (
    <List tall sheet={sheet} className={styles.links}>
      {links.map((link) => (
        <li key={link.url + link.title} className={rowClass}>
          <LinkOpen link={link}>
            <small className={styles.where}>
              {linkKind(link).label} <span>{host(link.url)}</span>
            </small>
          </LinkOpen>
        </li>
      ))}
    </List>
  );
}
