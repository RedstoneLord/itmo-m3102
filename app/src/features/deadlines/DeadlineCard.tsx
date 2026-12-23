import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { easeUpdate, useIceChange } from '../../components/ice/events';
import { sparkFrom } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import { GROUP_REPO } from '../../services/github';
import { resolveSubjectFolder } from '../../data/m3102';
import { filePath, useGroupStore, type GroupDeadline } from '../group/groupStore';
import { useMeStore } from '../group/meStore';
import { useProfileStore } from '../group/profileStore';
import { deadlineSubjectId } from '../subjects/subjectStats';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { deadlineInfo, splitDeadlineName } from './deadlineInfo';
import { queuePlace, type QueueEntry } from './queueStore';
import styles from './DeadlinesPage.module.css';

/**
 * Метку queue-signup ставит workflow label-deadline-signups.yml в репозитории группы: через ?labels=
 * GitHub разрешает ставить метки только участникам репозитория, у остальных запись терялась.
 * Без имени заголовок — просто «[id]»: человека назовёт его GitHub-аккаунт.
 */
export function joinQueueUrl(deadlineId: string, name: string): string {
  const { owner, repo } = GROUP_REPO;
  const title = name ? `[${deadlineId}] ${name}` : `[${deadlineId}]`;
  return `https://github.com/${owner}/${repo}/issues/new?title=${encodeURIComponent(title)}`;
}

/** Сколько человек видно в очереди без раскрытия: у длинных очередей кнопка записи иначе уезжала за экран */
const QUEUE_PREVIEW = 3;

export const formatFull = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Связи дедлайна: предмет «АИСД - Лаба» → страница предмета, его конспекты и папка лабораторных группы */
function DeadlineLinks({ name }: { name: string }) {
  const subjectId = deadlineSubjectId(name);
  const subjectName = useSubjectsStore((state) => state.subjects.find((subject) => subject.id === subjectId)?.name);
  const labsFolder = useGroupStore((state) => {
    const file = state.files.find(
      (item) => item.path.startsWith('Лабораторные/') && resolveSubjectFolder(item.path.split('/')[1] ?? '') === subjectId,
    );
    return file && file.path.split('/').slice(0, 2).join('/');
  });
  if (!subjectId || !subjectName) return null;
  return (
    <p className={styles.links}>
      <Link to={`/subjects/${subjectId}`}>{subjectName}</Link>
      <Link to={`/materials?s=${subjectId}`}>Конспекты</Link>
      {labsFolder && <Link to={filePath(labsFolder)}>Лабораторные</Link>}
    </p>
  );
}

const DUE_TONES = { late: 'error', urgent: 'error', soon: 'warning', ok: 'success' } as const;

/** Срок на метке: красный — просрочен или меньше суток, оранжевый — до трёх дней, зелёный — время есть */
export function DueTag({ iso }: { iso: string }) {
  const { label, state } = deadlineInfo(iso);
  return (
    <span className="ice-tag" data-ice-tone={DUE_TONES[state]}>
      {label}
    </span>
  );
}

/** Название: предмет — отдельной меткой */
export function DeadlineName({ name }: { name: string }) {
  const { tag, title } = splitDeadlineName(name);
  return (
    <>
      {tag && (
        <span className="ice-tag" data-ice-tone="info">
          {tag}
        </span>
      )}{' '}
      {title}
    </>
  );
}

/** Личная отметка «выполнено»; при включении — искры от галочки (lib/celebrate.ts) */
export function DoneCheck({ item, done, label, className }: { item: GroupDeadline; done: boolean; label: string; className?: string }) {
  const toggleDone = useGroupStore((state) => state.toggleDeadlineDone);
  const ref = useIceChange<HTMLButtonElement>(({ checked }, target) => {
    if (checked) sparkFrom(target);
    toggleDone(item.id, checked);
  });
  return <button ref={ref} type="button" role="checkbox" aria-checked={done} aria-label={label} className={className} />;
}

export interface DeadlineViewProps {
  item: GroupDeadline;
  done: boolean;
  queue: QueueEntry[];
  /** Очередь хоть раз загружалась (показываем сохранённую, даже если обновить сейчас не вышло) */
  queueKnown: boolean;
  onJoined: () => void;
}

/** Всё, что делают со сроком: связи, запись в очередь, «выполнено», сама очередь. Общее для карточки и раскрытой строки списка */
export function DeadlineDetails({ item, done, queue, queueKnown, onJoined, main }: DeadlineViewProps & { main?: boolean }) {
  const openProfile = useProfileStore((state) => state.open);
  const me = useMeStore((state) => state.login);
  const [name, setName] = useState('');
  const [expanded, setExpanded] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const myPlace = queuePlace(queue, me);
  const shown = expanded ? queue : queue.slice(0, QUEUE_PREVIEW);
  // Моя запись глубоко в очереди: без раскрытия она не видна — показываем её отдельно, с настоящим номером
  const pinMine = !expanded && myPlace !== null && myPlace > QUEUE_PREVIEW;

  function join() {
    window.open(joinQueueUrl(item.id, name.trim()), '_blank', 'noopener');
    onJoined();
  }

  return (
    <>
      <DeadlineLinks name={item.name} />

      {/* Действия — над очередью: у длинной очереди кнопка записи иначе уезжала за границу экрана */}
      <form
        className={styles.join}
        onSubmit={(event) => {
          event.preventDefault();
          join();
        }}
      >
        <span className="ice-field">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Имя (необязательно)"
            aria-label={`Имя для очереди «${item.name}»: можно оставить пустым`}
          />
        </span>
        {/* Главное действие на экране одно — у раскрытой строки; среди восьми карточек кнопка обычная */}
        <button type="submit" className="ice-button" data-main={main ? '' : undefined}>
          <span>В очередь</span>
          <i data-ice-icon="arrow-out" />
        </button>
      </form>
      <label className="ice-choice">
        <DoneCheck item={item} done={done} label="Выполнено для меня" />
        Выполнено для меня
      </label>

      <div className={styles.queueHead}>
        Очередь <span>{queueKnown ? (myPlace ? `Вы №${myPlace} из ${queue.length}` : `${queue.length} чел.`) : 'не загрузилась'}</span>
      </div>
      <ol ref={list} className={cn('ice-list', styles.queue)}>
        {queue.length === 0 ? (
          <li className={styles.quiet}>{queueKnown ? 'Очередь пока пуста' : 'Появится, когда GitHub ответит'}</li>
        ) : (
          <>
            {shown.map((entry, index) => (
              <QueueRow key={entry.url} entry={entry} place={index + 1} mine={myPlace === index + 1} onOpenProfile={openProfile} />
            ))}
            {pinMine && (
              <>
                <li className={styles.quiet} aria-hidden>
                  …
                </li>
                <QueueRow entry={queue[myPlace - 1]!} place={myPlace} mine onOpenProfile={openProfile} />
              </>
            )}
          </>
        )}
      </ol>
      {queue.length > QUEUE_PREVIEW && (
        <button
          type="button"
          className={cn('ice-quiet', styles.toggle)}
          onClick={() => easeUpdate(list.current, () => setExpanded(!expanded))}
          aria-expanded={expanded}
        >
          <i data-ice-icon="chevron" />
          {expanded ? 'Свернуть' : `Показать всех · ещё ${queue.length - QUEUE_PREVIEW}`}
        </button>
      )}
    </>
  );
}

export function DeadlineCard(props: DeadlineViewProps) {
  const { item, done } = props;
  return (
    <article className={cn('ice-material', styles.card, done && styles.done)} data-day-row={item.id}>
      <DueTag iso={item.deadline} />
      <h3>
        <DeadlineName name={item.name} />
      </h3>
      <p className={styles.quiet}>
        до {formatFull(item.deadline)}
        {item.note && ` · ${item.note}`}
      </p>
      <DeadlineDetails {...props} />
    </article>
  );
}

/** Лица первых в очереди: видно, кто уже записался, без раскрытия строки */
export function QueueFaces({ queue, me }: { queue: QueueEntry[]; me: string | null }) {
  if (!queue.length) return <span className={styles.nobody}>очередь пуста</span>;
  const shown = queue.slice(0, 4);
  return (
    <span className={styles.faces} role="img" aria-label={`${queue.length} в очереди: ${shown.map((entry) => entry.name).join(', ')}`}>
      {shown.map((entry) =>
        entry.login ? (
          <img
            key={entry.url}
            src={`https://github.com/${encodeURIComponent(entry.login)}.png?size=48`}
            alt=""
            loading="lazy"
            data-me={entry.login === me || undefined}
          />
        ) : (
          <b key={entry.url}>{entry.name.charAt(0)}</b>
        ),
      )}
      {queue.length > shown.length && <small>+{queue.length - shown.length}</small>}
    </span>
  );
}

interface QueueRowProps {
  entry: QueueEntry;
  /** Номер в очереди с единицы */
  place: number;
  /** Это я («Найти себя») — строка подсвечена */
  mine: boolean;
  onOpenProfile: (login: string) => void;
}

function QueueRow({ entry, place, mine, onOpenProfile }: QueueRowProps) {
  return (
    <li className={cn('ice-row', styles.person)} data-current={mine ? '' : undefined}>
      <span className={styles.place}>{place}</span>
      {/* Студент группы — с фото, нажатие открывает профиль; чужой — его запись на GitHub */}
      {entry.login && <img className="ice-avatar" src={`https://github.com/${encodeURIComponent(entry.login)}.png?size=40`} alt="" loading="lazy" />}
      <span className={styles.who}>
        {entry.login ? (
          <button type="button" className="ice-open" onClick={() => onOpenProfile(entry.login!)} aria-label={`${entry.name} — открыть профиль`}>
            <span>{entry.name}</span>
          </button>
        ) : (
          <a className="ice-open" href={entry.url} target="_blank" rel="noopener noreferrer">
            <span>{entry.name}</span>
          </a>
        )}
        {entry.note && <small>{entry.note}</small>}
      </span>
      {entry.outside && (
        <span className={cn('ice-above', styles.outside)} role="img" aria-label="GitHub-аккаунт не из списка группы" data-ice-tip="">
          <i data-ice-icon="circle-alert" />
        </span>
      )}
      {/* Заявка студента группы — ссылка на её issue (у чужого запись и есть ссылка с именем) */}
      {entry.login && (
        <a
          className="ice-quiet ice-square ice-above"
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          data-ice-tip="Заявка на GitHub"
          aria-label={`Заявка: ${entry.name}, на GitHub`}
        >
          <i data-ice-icon="external" />
        </a>
      )}
    </li>
  );
}
