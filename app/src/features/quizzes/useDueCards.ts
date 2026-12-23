import { useMemo } from 'react';
import type { ISODate } from '../../types/models';
import { useLectureNotesStore } from '../materials/lectureNotesStore';
import { quizExists } from './quizSources';
import { dueCards, useQuizStore, type ReviewCard } from './quizStore';

/**
 * Вопросы, которые пора повторить и которые ещё можно задать: у записей об ошибках теста может уже не быть.
 * Записи не стираем — конспект мог не догрузиться, и тогда пропало бы настоящее повторение.
 */
export function useDueCards(today: ISODate): ReviewCard[] {
  const review = useQuizStore((state) => state.review);
  const notes = useLectureNotesStore((state) => state.lectureNotes);
  return useMemo(() => dueCards(review, today).filter((card) => quizExists(card.quiz, notes)), [review, notes, today]);
}
