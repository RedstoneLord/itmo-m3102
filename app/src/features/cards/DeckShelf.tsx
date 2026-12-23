import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { buttonClass } from '../../components/ui/Button';
import { Section } from '../../components/ui/Section';
import { pluralize } from '../../lib/pluralize';
import type { ISODate, Subject } from '../../types/models';
import { SubjectScene } from '../subjects/SubjectScene';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { cardFileByKey, cardFilesOfSubject } from './cardsData';
import { useCardStore } from './cardStore';
import styles from './DeckShelf.module.css';

/** Колоды карточек по предметам: рубашка — чертёж предмета. Наведение раздвигает колоду, нажатие начинает занятие */
export function DeckShelf({ today }: { today: ISODate }) {
  const subjects = useSubjectsStore((state) => state.subjects);
  const states = useCardStore((state) => state.states);
  const due = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [id, state] of Object.entries(states)) {
      const subject = cardFileByKey(id.slice(0, id.lastIndexOf('#')))?.subjectId;
      if (subject && state.due <= today) counts[subject] = (counts[subject] ?? 0) + 1;
    }
    return counts;
  }, [states, today]);
  const decks = subjects.map((subject) => ({ subject, files: cardFilesOfSubject(subject.id).length })).filter(({ files }) => files > 0);
  if (!decks.length) return null;
  return (
    <Section
      title="Карточки по конспектам"
      bare
      action={
        <Link to="/cards" className={buttonClass('ghost', 'sm')}>
          Все предметы вперемешку
        </Link>
      }
    >
      <ul className={styles.shelf}>
        {decks.map(({ subject, files }) => (
          <SubjectDeck key={subject.id} subject={subject} files={files} due={due[subject.id] ?? 0} />
        ))}
      </ul>
    </Section>
  );
}

function SubjectDeck({ subject, files, due }: { subject: Subject; files: number; due: number }) {
  const [play, setPlay] = useState(false);
  return (
    <li>
      <Link
        to={`/cards?subject=${subject.id}`}
        className={styles.deck}
        onPointerEnter={(event) => event.pointerType === 'mouse' && setPlay(true)}
        onPointerLeave={() => setPlay(false)}
      >
        <span className={styles.stack} aria-hidden>
          {[2, 1, 0].map((at) => (
            <span key={at} style={{ '--at': at } as CSSProperties}>
              {at === 0 && <SubjectScene subjectId={subject.id} name={subject.name} play={play} />}
            </span>
          ))}
        </span>
        <strong>{subject.name}</strong>
        <small>{due > 0 ? `Пора повторить: ${due}` : pluralize(files, ['конспект', 'конспекта', 'конспектов'])}</small>
      </Link>
    </li>
  );
}
