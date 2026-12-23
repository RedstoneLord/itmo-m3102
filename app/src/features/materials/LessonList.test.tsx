// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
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

it('один файл открывается одним нажатием, метка PDF ведёт сразу в него, под названием — разделы', () => {
  render(
    <MemoryRouter>
      <LessonList notes={notes} />
    </MemoryRouter>,
  );
  const links = screen.getAllByRole('link').map((link) => [link.getAttribute('aria-label'), decodeURIComponent(link.getAttribute('href')!)]);
  expect(links).toEqual([
    ['PDF: Матрицы', '/materials/notes/gh:a/l1.pdf'],
    ['Лекция 1. Определители', '/materials/notes/gh:a/l1b.md'],
    ['Лекция 11-12. Пределы', '/materials/notes/gh:a/l11.md'],
    ['Том 1, PDF', '/materials/notes/gh:a/book.pdf'],
  ]);
  expect(screen.getByText('Размерность · Ранг матрицы')).toBeTruthy();
  expect(screen.getByText('11–12')).toBeTruthy();
});

it('занятие из нескольких файлов раскрывается, как папка; раскрытое помнит адрес', () => {
  const Address = () => <output>{new URLSearchParams(useLocation().search).getAll('f').join()}</output>;
  const page = (at: string) => (
    <MemoryRouter initialEntries={[at]}>
      <LessonList notes={notes} />
      <Address />
    </MemoryRouter>
  );
  const files = () => screen.queryAllByRole('link', { name: /^(Текст|PDF)( |$)/ }).map((link) => link.getAttribute('href')!);
  const first = render(page('/materials?s=la'));
  const folder = screen.getByRole('button', { name: 'Лекция 1. Матрицы, 2 файла' });
  expect(files()).toEqual([]);
  fireEvent.click(folder);
  expect(folder.getAttribute('aria-expanded')).toBe('true');
  expect(files()).toEqual(['/materials/notes/gh:a/l1.md', '/materials/notes/gh:a/l1.pdf']);
  expect(screen.getByRole('status').textContent).toBe('gh:a/l1.md');
  fireEvent.click(folder);
  expect(files()).toEqual([]);
  expect(screen.getByRole('status').textContent).toBe('');
  first.unmount();

  render(page('/materials?s=la&f=gh:a/l1.md'));
  expect(files()).toHaveLength(2);
});

it('последняя лекция — по номеру, а не по порядку файлов; лекций нет — последняя практика', () => {
  expect(latestLesson([...notes].reverse())?.id).toBe('gh:a/l11.md');
  expect(latestLesson([note('p2.md', 'Практика 2', 'Вторая'), note('p10.md', 'Практика 10', 'Десятая')])?.id).toBe('gh:p10.md');
  expect(latestLesson([note('x.md', 'Тесты', 'Тест')])).toBeUndefined();
});
