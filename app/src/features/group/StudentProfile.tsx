import { useEffect, useRef, type CSSProperties } from 'react';
import { buttonClass } from '../../components/ui/Button';
import { GithubMark } from '../../components/ui/GithubMark';
import { Modal } from '../../components/ui/Modal';
import { TelegramMark } from '../../components/ui/TelegramMark';
import { M3102_STUDENTS, type Student } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { reducedMotionNow } from '../../lib/motion';
import { REPO_URL } from '../../services/github';
import { useQueueStore } from '../deadlines/queueStore';
import { useGroupStore } from './groupStore';
import { HogStage } from './hogs/HogStage';
import { leap, roster, type Actor } from './hogs/stage';
import { KHINKALI, studentKhinkaliCount, useKhinkali } from './khinkali';
import { KhinkaliMark } from './KhinkaliHeap';
import { useMeStore } from './meStore';
import { useProfileStore } from './profileStore';
import { pluralize } from '../../lib/pluralize';
import type { GameArt } from '../../components/hedgehog/hogArt';
import '../../ice/sheet.css';
import styles from './StudentProfile.module.css';

/**
 * Профиль студента — одно окно на всё приложение (AppShell), открывается из «Студентов» и из очереди дедлайнов.
 * Что есть в открытых данных GitHub — уже настоящее: число коммитов и места в очередях сдачи.
 * Листания между студентами нет — владелец попросил убрать.
 */
export function StudentProfile() {
  const login = useProfileStore((state) => state.login);
  const close = useProfileStore((state) => state.close);
  const student = login ? M3102_STUDENTS.find((item) => item.github.toLowerCase() === login.toLowerCase()) : undefined;
  // Пока окно закрывается, студент уже сброшен — показываем прошлого, иначе закрытию нечего показать
  const last = useRef(student);
  if (student) last.current = student;
  const shown = student ?? last.current;

  return (
    <Modal
      open={Boolean(student)}
      onClose={close}
      title={shown?.name ?? 'Профиль студента'}
      size="sm"
      cover={shown && <Scene key={shown.github} student={shown} open={Boolean(student)} />}
    >
      {shown && <ProfileBody key={shown.github} student={shown} />}
    </Modal>
  );
}

/** Сцена над именем: ёжик запрыгивает сюда из списка и сразу берётся за своё */
function Scene({ student, open }: { student: Student; open: boolean }) {
  const actor = useRef<Actor | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // Закрыли — ёжик возвращается на своё место в списке
  useEffect(() => (open ? () => roster.get(student.github)?.enter(0.12) : undefined), [open, student.github]);

  async function arrive(stage: Actor, art: GameArt) {
    actor.current = stage;
    const home = roster.get(student.github);
    if (home && !reducedMotionNow()) {
      const from = home.spot();
      home.play(false);
      home.leave();
      // Окно ещё растёт, поэтому место приземления — функцией
      await leap(art, from, () => stage.spot());
      if (!alive.current) return;
      stage.enter(0, true);
    } else stage.enter(0.1);
    setTimeout(() => alive.current && stage.play(true), 620);
  }

  return (
    <div className={styles.scene} onClick={() => actor.current?.play(!actor.current.playing())}>
      <HogStage login={student.github} className={styles.hog} onReady={(stage, art) => void arrive(stage, art)} />
      {/* Тот же адрес фото, что в списке (?size=160): другой размер — другой файл, и уже видное фото качалось заново */}
      <img
        className={styles.avatar}
        src={`https://github.com/${encodeURIComponent(student.github)}.png?size=160`}
        alt=""
        onError={(event) => event.currentTarget.remove()}
      />
    </div>
  );
}

function ProfileBody({ student }: { student: Student }) {
  const login = student.github.toLowerCase();
  const github = `https://github.com/${encodeURIComponent(student.github)}`;
  const isMe = useMeStore((state) => state.login === student.github);
  const khinkali = useKhinkali();
  const eaten = studentKhinkaliCount(khinkali, student);
  const commits = useProfileStore((state) => state.commits?.[login]);
  const commitsLoaded = useProfileStore((state) => state.commits !== null);
  const error = useProfileStore((state) => state.error);
  const queues = useQueueStore((state) => state.queues);
  const queueLoaded = useQueueStore((state) => state.at > 0);
  const refreshQueues = useQueueStore((state) => state.refreshIfStale);
  const deadlines = useGroupStore((state) => state.deadlines);
  useEffect(refreshQueues, [refreshQueues]);

  // Где студент стоит: дедлайн, место и сколько всего — по порядку сроков
  const places = deadlines.flatMap((deadline) => {
    const queue = queues[deadline.id] ?? [];
    const index = queue.findIndex((entry) => entry.login?.toLowerCase() === login);
    return index < 0 ? [] : [{ deadline, place: index + 1, total: queue.length, url: queue[index]!.url }];
  });

  return (
    <div className={styles.profile}>
      <p className={styles.fact}>
        {student.fact}
        {student.role && <span className="ice-tag">{student.role}</span>}
        {isMe && (
          <span className="ice-tag" data-ice-tone="info">
            Это вы
          </span>
        )}
      </p>

      <div className={styles.links}>
        {student.telegram && (
          <a
            className={buttonClass('secondary', 'sm')}
            href={`https://t.me/${encodeURIComponent(student.telegram)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <TelegramMark size={16} />@{student.telegram}
          </a>
        )}
        <a className={buttonClass('secondary', 'sm')} href={github} target="_blank" rel="noopener noreferrer">
          <GithubMark size={16} />@{student.github}
        </a>
      </div>

      {eaten > 0 && (
        <div className={styles.khinkali}>
          <span className={styles.plate} aria-hidden>
            {Array.from({ length: eaten }, (_, index) => (
              <span key={index} style={{ '--i': index } as CSSProperties}>
                <KhinkaliMark size={20} />
              </span>
            ))}
          </span>
          <span>{pluralize(eaten, KHINKALI)}</span>
        </div>
      )}

      <dl className={cn('ice-facts', styles.facts)} data-lines data-ends>
        <dt>Коммиты</dt>
        <dd>
          <a href={`${REPO_URL}/commits?author=${encodeURIComponent(student.github)}`} target="_blank" rel="noopener noreferrer">
            {commits ?? (commitsLoaded ? 0 : '…')}
          </a>
        </dd>
        {places.length === 0 && (
          <>
            <dt>Очереди на сдачу</dt>
            <dd>{queueLoaded ? 'нигде не стоит' : '…'}</dd>
          </>
        )}
        {places.map(({ deadline, place, total, url }) => (
          <PlaceRow key={deadline.id} name={deadline.name} place={place} total={total} url={url} />
        ))}
      </dl>

      {error && <p className={styles.stale}>Показаны сохранённые данные: {error}.</p>}
    </div>
  );
}

function PlaceRow({ name, place, total, url }: { name: string; place: number; total: number; url: string }) {
  return (
    <>
      <dt>Очередь: {name}</dt>
      <dd>
        <a href={url} target="_blank" rel="noopener noreferrer">
          {place}-й из {total}
        </a>
      </dd>
    </>
  );
}
