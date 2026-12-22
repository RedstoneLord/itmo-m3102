// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { useSettingsStore } from '../features/settings/settingsStore';
import { App } from './App';
import { useMeStore } from '../features/group/meStore';

// Хранилище в тестах пустое — делаем посетителя, который уже заходил и выбрал «Я гость»: иначе встало бы окно «Кто вы?»
beforeEach(() => {
  useSettingsStore.setState({ onboarded: true });
  useMeStore.setState({ login: null, guest: true });
});

const heading = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name }, { timeout: 10_000 });

it('навигация: меню → предметы → предмет, «Назад» возвращает по шагам', async () => {
  window.location.hash = '#/today';
  render(<App />);
  // Сеть в тестах отключена — главная всё равно открывается на сохранённых данных
  expect(await screen.findByRole('region', { name: 'Ближайшая пара' }, { timeout: 10_000 })).toBeTruthy();

  const menu = screen.getAllByRole('navigation')[0]!;
  await userEvent.click(within(menu).getByRole('link', { name: /Предметы/ }));
  expect(await heading('Предметы')).toBeTruthy();

  await userEvent.click(await screen.findByRole('link', { name: 'Алгоритмы и структуры данных' }));
  expect(await heading('Алгоритмы и структуры данных')).toBeTruthy();
  expect(window.location.hash).toBe('#/subjects/aisd');

  window.history.back();
  expect(await heading('Предметы')).toBeTruthy();
  window.history.back();
  expect(await screen.findByRole('region', { name: 'Ближайшая пара' }, { timeout: 10_000 })).toBeTruthy();
  // Ленивые страницы в первый раз компилируются — под нагрузкой всего набора это дольше 5 с
}, 45_000);

it('старый адрес /calendar открывает месяц расписания', async () => {
  window.location.hash = '#/calendar';
  render(<App />);
  expect(await heading('Расписание')).toBeTruthy();
  expect(window.location.hash).toBe('#/schedule?view=month');
  expect(screen.getByRole('radio', { name: 'Месяц', checked: true })).toBeTruthy();
}, 45_000);

it('старый адрес /homework открывает вкладку «Домашние задания» страницы «Дедлайны»', async () => {
  window.location.hash = '#/homework';
  render(<App />);
  expect(await heading('Домашнее задание')).toBeTruthy();
  expect(window.location.hash).toBe('#/deadlines?tab=homework');
  expect(screen.getByRole('tab', { name: /Домашние задания/, selected: true })).toBeTruthy();
}, 45_000);
