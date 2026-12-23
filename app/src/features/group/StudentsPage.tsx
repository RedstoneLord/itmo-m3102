import { useEffect, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { buttonClass } from '../../components/ui/Button';
import { GithubMark } from '../../components/ui/GithubMark';
import { rowClass } from '../../components/ui/List';
import { PageHeader } from '../../components/ui/PageHeader';
import { TelegramMark } from '../../components/ui/TelegramMark';
import { cn } from '../../lib/cn';
import { pluralize } from '../../lib/pluralize';
import { M3102_STUDENTS } from '../../data/m3102';
import { REPO_URL } from '../../services/github';
import { useMeStore } from './meStore';
import { useProfileStore } from './profileStore';
import styles from './StudentsPage.module.css';

/** 1 хинкалина, 2 хинкали, 5 хинкалей */
const KHINKALI: [string, string, string] = ['хинкалина', 'хинкали', 'хинкалей'];
const KHINKALI_URL = `${REPO_URL}/blob/master/data/khinkali.json`;

type RawKhinkaliData = Record<string, unknown> | Array<{ nick?: string; github?: string; name?: string; count?: number; khinkali?: number }>;

function studentKhinkaliCount(data: RawKhinkaliData | null, student: { github: string; name: string }): number {
  if (!data) return 0;
  const map: unknown =
    (data as { students?: unknown }).students && typeof (data as { students?: unknown }).students === 'object'
      ? (data as { students: unknown }).students
      : data;
  if (Array.isArray(map)) {
    const nickLow = student.github.toLowerCase();
    const nameLow = student.name.toLowerCase();
    const hit = map.find((x: { nick?: string; github?: string; name?: string; count?: number; khinkali?: number }) => {
      const k = String(x?.nick ?? x?.github ?? x?.name ?? '').toLowerCase();
      return k === nickLow || k === nameLow;
    });
    return hit ? Number(hit.count ?? hit.khinkali ?? 0) || 0 : 0;
  }
  if (map && typeof map === 'object') {
    const nickLow = student.github.toLowerCase();
    const nameLow = student.name.toLowerCase();
    const surnameLow = student.name.split(' ')[0]?.toLowerCase() ?? '';
    for (const [k, v] of Object.entries(map as Record<string, unknown>)) {
      const kl = k.toLowerCase();
      if (kl === nickLow || kl === nameLow || kl === surnameLow) {
        return Number(v) || 0;
      }
    }
  }
  return 0;
}

function totalKhinkaliCount(data: RawKhinkaliData | null, students: typeof M3102_STUDENTS): number {
  if (data && typeof (data as { total?: unknown }).total === 'number') {
    return (data as { total: number }).total;
  }
  return students.reduce((sum, s) => sum + studentKhinkaliCount(data, s), 0);
}

/** Студенты группы М3102 списком: фото с GitHub, факт о себе, хинкали и контакты; строка открывает профиль. */
export function StudentsPage() {
  // Профиль — общее окно в AppShell (useProfileStore), не адрес: смена адреса перерисовывает всё приложение,
  // и окно «застывало». ?u=логин в ссылке только открывает профиль — и сразу убирается из адреса
  const [params, setParams] = useSearchParams();
  const openProfile = useProfileStore((state) => state.open);
  const prepareProfile = useProfileStore((state) => state.prepare);
  const me = useMeStore((state) => state.login);
  const [khinkali, setKhinkali] = useState<RawKhinkaliData | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchKhinkali() {
      const urls = ['./data/khinkali.json', './classic/data/khinkali.json', '/data/khinkali.json'];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const json = (await res.json()) as RawKhinkaliData;
            if (!cancelled) setKhinkali(json);
            return;
          }
        } catch {}
      }
      try {
        const res = await fetch('https://raw.githubusercontent.com/RedstoneLord/itmo-m3102/master/data/khinkali.json');
        if (res.ok) {
          const json = (await res.json()) as RawKhinkaliData;
          if (!cancelled) setKhinkali(json);
        }
      } catch {}
    }
    void fetchKhinkali();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(prepareProfile, [prepareProfile]);
  useEffect(() => {
    const login = params.get('u');
    if (!login) return;
    // Сначала чистим адрес, потом открываем: запись профиля в истории должна лечь поверх уже чистого адреса
    setParams({}, { replace: true });
    openProfile(login);
  }, [params, setParams, openProfile]);

  const total = totalKhinkaliCount(khinkali, M3102_STUDENTS);
  // На компьютере список идёт двумя колонками сверху вниз: алфавит читается по колонке, а не змейкой
  const half = Math.ceil(M3102_STUDENTS.length / 2);

  return (
    <>
      <PageHeader
        title="Студенты"
        subtitle={`${pluralize(M3102_STUDENTS.length, ['человек', 'человека', 'человек'])} в группе М3102. Нажмите на имя, чтобы открыть профиль.`}
        actions={
          <a
            className={buttonClass('secondary')}
            href={KHINKALI_URL}
            target="_blank"
            rel="noreferrer"
            title={`Вся группа съела ${pluralize(total, KHINKALI)}. Счёт ведут вручную в data/khinkali.json; нажмите, чтобы открыть файл`}
          >
            <span aria-hidden>🥟</span>
            {pluralize(total, KHINKALI)}
          </a>
        }
      />
      <ul className={cn('ice-list', styles.list)} data-sheet data-tall style={{ '--half': half } as CSSProperties}>
        {M3102_STUDENTS.map((student, index) => {
          const github = `https://github.com/${encodeURIComponent(student.github)}`;
          const isMe = student.github === me;
          const count = studentKhinkaliCount(khinkali, student);
          const [surname = '', name = '', patronymic = ''] = student.name.split(' ');
          return (
            <li key={student.github} className={cn(rowClass, styles.row)} data-current={isMe || undefined} data-top={index === half || undefined}>
              <span className={cn('ice-avatar', styles.avatar)} aria-hidden>
                {surname[0]}
                {name[0]}
                <img src={`${github}.png?size=160`} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />
              </span>
              <button type="button" className="ice-open" onClick={() => openProfile(student.github)}>
                <span>
                  <strong>
                    {surname} {name} <span className={styles.patronymic}>{patronymic}</span>
                  </strong>
                  <small className={styles.about}>
                    {student.fact}
                    {student.role && <span className="ice-tag">{student.role}</span>}
                    {isMe && (
                      <span className="ice-tag" data-ice-tone="info">
                        Это вы
                      </span>
                    )}
                  </small>
                </span>
              </button>
              {khinkali && (
                <span className={styles.khinkali} title={`Съедено: ${pluralize(count, KHINKALI)}`} aria-label={pluralize(count, KHINKALI)}>
                  <span aria-hidden>🥟</span>
                  {count}
                </span>
              )}
              <span className={cn('ice-above', styles.links)}>
                {student.telegram && (
                  <a
                    className={cn(buttonClass('ghost', 'sm'), 'ice-square')}
                    href={`https://t.me/${encodeURIComponent(student.telegram)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Telegram: @${student.telegram}`}
                    title={`@${student.telegram}`}
                  >
                    <TelegramMark size={16} />
                  </a>
                )}
                <a
                  className={cn(buttonClass('ghost', 'sm'), 'ice-square', styles.github)}
                  href={github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`GitHub: @${student.github}`}
                  title={`@${student.github}`}
                >
                  <GithubMark size={16} />
                </a>
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.foot}>
        Хинкали группа считает вручную, <a href={KHINKALI_URL}>в файле репозитория</a>.
      </p>
    </>
  );
}
