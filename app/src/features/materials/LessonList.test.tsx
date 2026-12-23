// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import type { LectureNote } from '../../types/models';
import { latestLesson, LessonList } from './LessonList';

const note = (id: string, lectureNumber: string, title: string, content = '') =>
  ({
    id: `gh:${id}`,
    sourceRef: id,
    lectureNumber,
    title,
    content,
    contentType: id.endsWith('.md') ? 'markdown' : id.endsWith('.pdf') ? 'pdf' : 'link',
  }) as LectureNote;

const notes = [
  note('a/l1.md', 'Лекция 1', 'Матрицы', '## Размерность\n## Ранг матрицы\n'),
  note('a/l1.pdf', 'Лекция 1', 'Матрицы (PDF)'),
  note('a/l1b.md', 'Лекция 1', 'Определители'),
  note('a/l11.md', 'Лекция 11-12', 'Пределы'),
  note('a/book.pdf', 'Доп материалы', 'Том 1 (PDF)'),
];

it('каждый конспект открывается одним нажатием, его PDF — отдельной ссылкой, под названием — разделы', () => {
  render(
    <MemoryRouter>
      <LessonList notes={notes} />
    </MemoryRouter>,
  );
  const links = screen.getAllByRole('link').map((link) => [link.getAttribute('aria-label'), decodeURIComponent(link.getAttribute('href')!)]);
  expect(links).toEqual([
    ['Лекция 1. Матрицы', '/materials/notes/gh:a/l1.md'],
    ['PDF: Матрицы', '/materials/notes/gh:a/l1.pdf'],
    ['Лекция 1. Определители', '/materials/notes/gh:a/l1b.md'],
    ['Лекция 11-12. Пределы', '/materials/notes/gh:a/l11.md'],
    ['Том 1, PDF', '/materials/notes/gh:a/book.pdf'],
  ]);
  expect(screen.getByText('Размерность · Ранг матрицы')).toBeTruthy();
  expect(screen.getByText('11–12')).toBeTruthy();
});

it('последняя лекция — по номеру, а не по порядку файлов; лекций нет — последняя практика', () => {
  expect(latestLesson([...notes].reverse())?.id).toBe('gh:a/l11.md');
  expect(latestLesson([note('p2.md', 'Практика 2', 'Вторая'), note('p10.md', 'Практика 10', 'Десятая')])?.id).toBe('gh:p10.md');
  expect(latestLesson([note('x.md', 'Тесты', 'Тест')])).toBeUndefined();
});
