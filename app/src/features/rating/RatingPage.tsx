import { ExternalLink, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { Button, buttonClass } from '../../components/ui/Button';
import { Dropdown } from '../../components/ui/Dropdown';
import { EmptyState } from '../../components/ui/EmptyState';
import { LinesSkeleton } from '../../components/ui/LinesSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { M3102_STUDENTS } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { pluralize } from '../../lib/pluralize';
import { useMeStore } from '../group/meStore';
import { useMeChoice } from '../group/studentOptions';
import { Mountain } from './Mountain';
import { loadIfStale, useRatingStore } from './ratingStore';
import { average, LETTERS, letterOf, missing, nextLetter, placeOf, points, TABLES, tableUrl, type Part, type Result, type Table } from './tables';
import styles from './RatingPage.module.css';

type View = 'all' | Table['id'];

const VIEWS: { value: View; label: string }[] = [{ value: 'all', label: 'Все' }, ...TABLES.map(({ id, name }) => ({ value: id, label: name }))];
const STUDENTS = new Map(M3102_STUDENTS.map((student) => [student.github, student]));
const shortName = (login: string) => STUDENTS.get(login)!.name.split(' ').slice(0, 2).join(' ');

/** Баллы группы из открытых таблиц преподавателей: гора, свой разбор и список */
export function RatingPage() {
  const { tables, errors, at, loading, load } = useRatingStore();
  const me = useMeStore((state) => state.login);
  const [view, setView] = useState<View>('all');
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(loadIfStale, []);

  const results = useMemo(() => {
    const list = view === 'all' ? average(Object.values(tables)) : (tables[view] ?? []);
    return [...list].sort((a, b) => b.total - a.total);
  }, [tables, view]);
  const table = TABLES.find(({ id }) => id === view);
  const picked = chosen ?? me;
  const own = results.find(({ login }) => login === picked);
  const broken = table
    ? errors[table.id]
    : TABLES.filter(({ id }) => errors[id])
        .map(({ name }) => name)
        .join(', ');
  const time = at > 0 && new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <PageHeader
        title="Рейтинг"
        subtitle={`Баллы из открытых таблиц преподавателей${time ? `. Загружены в ${time}` : ''}`}
        actions={
          <Button variant="ghost" onClick={() => void load()} disabled={loading}>
            <LiveIcon icon={RefreshCw} size={16} />
            Обновить
          </Button>
        }
      />
      <Tabs label="Предмет" items={VIEWS} value={view} onChange={setView} />
      {broken && (
        <p className={styles.broken} role="status">
          {table ? `Не получилось: ${broken}. ` : `Не загрузилось: ${broken}. `}
          {table ? (
            <a href={tableUrl(table)} target="_blank" rel="noopener noreferrer">
              Открыть таблицу
            </a>
          ) : (
            'Остальное показано без этого.'
          )}
        </p>
      )}
      {results.length === 0 ? (
        loading || !at ? (
          <LinesSkeleton />
        ) : (
          <EmptyState title="Баллов пока нет" description="Нужен интернет: баллы читаются прямо из таблиц и на сайте не хранятся." />
        )
      ) : (
        <div className={styles.page}>
          <Mountain view={view} results={results} me={me} picked={picked} onPick={setChosen} />
          <div className={styles.side}>
            {own ? (
              <Breakdown key={`${view}${own.login}`} view={view} own={own} results={results} isMe={own.login === me} onView={setView} />
            ) : (
              <Meet />
            )}
          </div>
          <ol className={styles.list} aria-label="Вся группа">
            {results.map(({ login, total }) => (
              <li key={login}>
                <button type="button" aria-pressed={login === picked} onClick={() => setChosen(login)}>
                  <span className={styles.place}>{placeOf(results, login)}</span>
                  <span className={styles.name}>
                    {shortName(login)}
                    {login === me && <small>вы</small>}
                  </span>
                  <span className={styles.letter}>{letterOf(total)}</span>
                  <b>{points(total)}</b>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}

/** Себя ещё не выбрали: без этого гора — просто гора */
function Meet() {
  const choice = useMeChoice();
  return (
    <div className={styles.meet}>
      <h2>Где вы на горе?</h2>
      <p>Выберите себя: сайт покажет, сколько осталось до следующей оценки и что ещё можно сдать.</p>
      <Dropdown
        aria-label="Кто вы"
        placeholder="Выберите себя из списка группы"
        searchPlaceholder="Фамилия или ник на GitHub"
        searchable
        menuWidth={320}
        options={choice.options}
        value={choice.value}
        onChange={choice.onChange}
      />
      <p className={styles.quiet}>Или нажмите на любое лицо.</p>
    </div>
  );
}

function Breakdown({
  view,
  own,
  results,
  isMe,
  onView,
}: {
  view: View;
  own: Result;
  results: Result[];
  isMe: boolean;
  onView: (view: View) => void;
}) {
  const tables = useRatingStore((state) => state.tables);
  const table = TABLES.find(({ id }) => id === view);
  const next = nextLetter(own.total);
  const left = missing(own, results.length).slice(0, 4);
  return (
    <>
      <header className={styles.who}>
        <h2>{shortName(own.login)}</h2>
        <p>
          {placeOf(results, own.login)}-е место из {results.length}
        </p>
      </header>
      <p className={styles.total}>
        <strong>{points(own.total)}</strong>
        <span>
          {view === 'all' && 'в среднем по предметам. '}
          {next ? (
            <>
              До {next.letter} ещё {points(Math.ceil((next.from - own.total) * 10) / 10)}
            </>
          ) : (
            'Выше оценки нет'
          )}
        </span>
      </p>
      <Scale total={own.total} />

      {view === 'all' ? (
        <ul className={styles.subjects}>
          {TABLES.map(({ id, name }) => {
            const item = tables[id]?.find(({ login }) => login === own.login);
            return (
              item && (
                <li key={id}>
                  <button type="button" onClick={() => onView(id)}>
                    <span>{name}</span>
                    <b>{points(item.total)}</b>
                    <Scale total={item.total} />
                  </button>
                </li>
              )
            );
          })}
        </ul>
      ) : (
        <>
          {own.groups.map(({ name, parts }) => (
            <Group key={name} name={name} parts={parts} people={results.length} />
          ))}
          {left.length > 0 && (
            <div className={styles.left}>
              <h3>{isMe ? 'Что ещё можно сдать' : 'Ещё не сдано'}</h3>
              <ul>
                {left.map(({ name, max, taken }) => (
                  <li key={name}>
                    <span>{name}</span>
                    <small>
                      до {points(max)}, сдали {taken} из {results.length}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {table && (
            <a className={cn(buttonClass('ghost', 'sm'), styles.sheet)} href={tableUrl(table)} target="_blank" rel="noopener noreferrer">
              Таблица преподавателя
              <LiveIcon icon={ExternalLink} size={14} />
            </a>
          )}
        </>
      )}
    </>
  );
}

/** Полоса от 0 до 100 с делениями на оценках */
function Scale({ total }: { total: number }) {
  return (
    <span className={styles.scale} style={{ '--at': `${Math.min(100, total)}%` } as CSSProperties} aria-hidden>
      {LETTERS.map(({ letter, from }) => (
        <i key={letter} style={{ left: `${from}%` }} data-passed={total >= from || undefined} />
      ))}
    </span>
  );
}

/** Лабы, тесты: клетка на каждую, заполнена на столько, сколько за неё получено */
function Group({ name, parts, people }: { name: string; parts: Part[]; people: number }) {
  const got = parts.reduce((sum, part) => sum + (part.got ?? 0), 0);
  const max = parts.reduce((sum, part) => sum + part.max, 0);
  return (
    <section className={styles.group}>
      <h3>
        {name}
        <small>
          {points(got)} из {points(max)}
        </small>
      </h3>
      <ul>
        {parts.map((part) => (
          <li
            key={part.name}
            title={`${part.name}: ${part.got === null ? 'пока нет' : points(part.got)} из ${points(part.max)}. ${part.taken ? `Есть у ${pluralize(part.taken, ['человека', 'человек', 'человек'])} из ${people}` : 'Ещё ни у кого нет'}`}
            data-empty={part.got === null || undefined}
            data-later={part.taken === 0 || undefined}
            style={{ '--full': `${Math.min(100, ((part.got ?? 0) / part.max) * 100)}%`, '--weight': part.max } as CSSProperties}
          >
            {part.got === null ? '' : points(part.got)}
            <span className="sr-only">{`${part.name}: ${part.got === null ? 'пока нет' : `${points(part.got)} из ${points(part.max)}`}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
