import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { buttonClass } from '../../components/ui/Button';
import { GithubMark } from '../../components/ui/GithubMark';
import { PageHeader } from '../../components/ui/PageHeader';
import { TelegramMark } from '../../components/ui/TelegramMark';
import { M3102_STUDENTS, type Student } from '../../data/m3102';
import { cn } from '../../lib/cn';
import { usePrefersReducedMotion } from '../../lib/motion';
import { pluralize } from '../../lib/pluralize';
import { useSettingsStore } from '../settings/settingsStore';
import { HogStage } from './hogs/HogStage';
import { roster } from './hogs/stage';
import { KHINKALI, KHINKALI_URL, studentKhinkaliCount, totalKhinkaliCount, useKhinkali } from './khinkali';
import { KhinkaliHeap, KhinkaliMark } from './KhinkaliHeap';
import { useMeStore } from './meStore';
import { useProfileStore } from './profileStore';
import styles from './StudentsPage.module.css';

/** Общий снимок группы: у каждого свой ёжик с его вещью. Навёл — ёжик занялся делом, нажал — запрыгнул в профиль. */
export function StudentsPage() {
  // Профиль — общее окно в AppShell (useProfileStore), не адрес: смена адреса перерисовывает всё приложение,
  // и окно «застывало». ?u=логин в ссылке только открывает профиль — и сразу убирается из адреса
  const [params, setParams] = useSearchParams();
  const openProfile = useProfileStore((state) => state.open);
  const prepareProfile = useProfileStore((state) => state.prepare);
  const me = useMeStore((state) => state.login);
  const khinkali = useKhinkali();

  useEffect(prepareProfile, [prepareProfile]);
  useEffect(() => {
    const login = params.get('u');
    if (!login) return;
    // Сначала чистим адрес, потом открываем: запись профиля в истории должна лечь поверх уже чистого адреса
    setParams({}, { replace: true });
    openProfile(login);
  }, [params, setParams, openProfile]);
  useIdleLife();

  return (
    <>
      <PageHeader title="Студенты" subtitle={`Группа М3102, ${pluralize(M3102_STUDENTS.length, ['человек', 'человека', 'человек'])}`} />
      <ul className={styles.photo}>
        {M3102_STUDENTS.map((student, index) => (
          <Person
            key={student.github}
            student={student}
            index={index}
            isMe={student.github === me}
            khinkali={khinkali && studentKhinkaliCount(khinkali, student)}
            onOpen={() => openProfile(student.github)}
          />
        ))}
        <Heap total={khinkali ? totalKhinkaliCount(khinkali) : 0} />
      </ul>
    </>
  );
}

function Person({
  student,
  index,
  isMe,
  khinkali,
  onOpen,
}: {
  student: Student;
  index: number;
  isMe: boolean;
  khinkali: number | null;
  onOpen: () => void;
}) {
  const github = `https://github.com/${encodeURIComponent(student.github)}`;
  const [surname = '', name = ''] = student.name.split(' ');
  const play = (on: boolean) => roster.get(student.github)?.play(on);
  return (
    <li
      className={styles.person}
      data-me={isMe || undefined}
      onPointerEnter={(event) => event.pointerType === 'mouse' && play(true)}
      onPointerLeave={() => play(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && play(true)}
      onBlur={() => play(false)}
    >
      <div className={styles.stage}>
        <HogStage login={student.github} className={styles.hog} delay={(index % 6) * 0.05} />
        {(isMe || student.role) && <span className={styles.badge}>{isMe ? 'Это вы' : student.role}</span>}
      </div>
      <div className={styles.caption}>
        <span className={cn('ice-avatar', styles.avatar)} aria-hidden>
          {surname[0]}
          {name[0]}
          <img src={`${github}.png?size=160`} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />
        </span>
        <button type="button" className={styles.open} onClick={onOpen}>
          <strong>
            <span>{surname}</span> <span>{name}</span>
          </strong>
          <small>
            {student.fact}
            {khinkali !== null && (
              <span className={styles.count} title={`Съедено: ${pluralize(khinkali, KHINKALI)}`} aria-label={pluralize(khinkali, KHINKALI)}>
                <KhinkaliMark size={14} />
                {khinkali}
              </span>
            )}
          </small>
        </button>
      </div>
      <span className={styles.links}>
        {student.telegram && (
          <a
            className={cn(buttonClass('secondary', 'sm'), 'ice-square')}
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
          className={cn(buttonClass('secondary', 'sm'), 'ice-square')}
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
}

/** Последнее место на снимке — у хинкалей: лежат все, что съела группа */
function Heap({ total }: { total: number }) {
  const [fallen, setFallen] = useState(false);
  if (!total) return null;
  return (
    <li className={cn(styles.person, styles.heap)}>
      <div className={styles.stage}>
        <KhinkaliHeap count={total} onLand={() => setFallen(true)} />
      </div>
      <a className={styles.total} href={KHINKALI_URL} target="_blank" rel="noopener noreferrer">
        <strong>
          <span aria-hidden>{fallen ? <AnimatedNumber value={total} from={0} /> : 0}</span>
          <span className="sr-only">{total}</span> {pluralize(total, KHINKALI).replace(/^\d+\s*/, '')}
        </strong>
        <small>съела вся группа. Счёт ведут вручную в файле</small>
      </a>
    </li>
  );
}

/** Время от времени кто-нибудь один занимается своим делом: группа живёт и без курсора */
function useIdleLife() {
  const lively = useSettingsStore((state) => state.motion === 'full') && !usePrefersReducedMotion();
  useEffect(() => {
    if (!lively) return undefined;
    let last = '';
    let stop = 0;
    const timer = setInterval(() => {
      if (document.hidden || document.querySelector('[data-modal]') || [...roster.values()].some((actor) => actor.playing())) return;
      const seen = [...roster].filter(([login, actor]) => {
        const { y } = actor.spot();
        return login !== last && y > 120 && y < innerHeight;
      });
      const next = seen[Math.floor(Math.random() * seen.length)];
      if (!next) return;
      last = next[0];
      next[1].play(true);
      stop = window.setTimeout(() => next[1].play(false), 2600);
    }, 4200);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [lively]);
}
