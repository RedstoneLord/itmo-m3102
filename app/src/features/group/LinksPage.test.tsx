// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { useSyncStore } from '../../services/syncStore';
import { EditModeProvider } from '../settings/EditModeContext';
import { useGroupStore } from './groupStore';
import { linkKind, LinksPage } from './LinksPage';

it('тип ссылки — по адресу, явный kind из links.json главнее подписи', () => {
  expect(linkKind({ url: 'https://forms.gle/abc' }).label).toBe('Форма');
  expect(linkKind({ url: 'https://docs.google.com/spreadsheets/d/1/edit' }).label).toBe('Таблица');
  expect(linkKind({ url: 'https://docs.google.com/forms/d/1' }).label).toBe('Форма');
  expect(linkKind({ url: 'https://disk.yandex.ru/d/x' }).label).toBe('Диск');
  expect(linkKind({ url: 'https://drive.google.com/drive/folders/x' }).label).toBe('Диск');
  expect(linkKind({ url: 'https://is-itmo-c-26.github.io/lectures' }).label).toBe('Сайт');
  expect(linkKind({ url: 'https://github.com/Lipen/discrete-math' }).label).toBe('GitHub');
  expect(linkKind({ url: 'https://example.com' }).label).toBe('Ссылка');
  expect(linkKind({ url: 'https://example.com', kind: 'Видео' }).label).toBe('Видео');
});

it('строка — предмет, колонка — зачем ссылка; без предмета — в «Общее» последней', () => {
  const link = (title: string, subject: string, group: string) => ({
    title,
    subject,
    group,
    description: '',
    url: `https://example.com/${title}`,
    kind: '',
  });
  useGroupStore.setState({
    links: [link('Чат', '', 'Прочее'), link('Оценки', 'Линейная алгебра', 'Таблицы с баллами'), link('Сдать', 'Линейная алгебра', 'Сдача')],
  });
  useSyncStore.setState({ lastSync: Date.now() });
  render(
    <MemoryRouter>
      <EditModeProvider>
        <LinksPage embedded />
      </EditModeProvider>
    </MemoryRouter>,
  );
  expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)).toEqual(['Линейная алгебра', 'Общее']);
  expect(within(screen.getByRole('list', { name: 'Сдача' })).getByRole('link', { name: 'Сдать' })).toHaveProperty(
    'href',
    encodeURI('https://example.com/Сдать'),
  );
  expect(screen.queryByRole('searchbox')).toBeNull();
});
