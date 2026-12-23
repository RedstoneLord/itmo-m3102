// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import script from '../../public/switch/site-switch.js?raw';

interface SiteAddress {
  toModern: (hash: string) => string;
  toClassic: (hash: string) => string;
}
let address: SiteAddress;

const LECTURE = 'Конспекты/Линейная_Алгебра/Лекция_1/Матрицы.md';
const encoded = LECTURE.split('/').map(encodeURIComponent).join('/');

/** Обычный скрипт без сборки: выполняем, как браузер на странице этой версии */
const open = (side: 'modern' | 'classic') => {
  document.documentElement.setAttribute('data-site-style', side);
  new Function(script)();
};

beforeAll(() => {
  open('modern');
  address = (window as unknown as { siteAddress: SiteAddress }).siteAddress;
});

describe('адрес страницы в двух версиях сайта', () => {
  it.each([
    ['#/today', ''],
    ['#/schedule?date=2026-12-24', 'schedule/2026-12-24'],
    ['#/schedule?view=month', 'month'],
    ['#/deadlines?tab=homework', 'homework'],
    ['#/deadlines', 'deadlines'],
    [`#/materials/notes/gh:${encoded}?at=%D0%9E%D0%BF`, `note/${encoded}`],
    ['#/materials/notes/my-own-note', 'materials'],
    ['#/files/%D0%9C/a.pdf', 'view/%D0%9C/a.pdf'],
    ['#/files/%D0%97/a.mp3', 'audio/%D0%97/a.mp3'],
    ['#/subjects/dm/exam', 'subjects'],
    ['#/game', 'hedgehog'],
    ['#/collection/slots', 'collection/slots'],
    ['#/rating', ''],
  ])('новая %s → классическая %s', (modern, classic) => expect(address.toClassic(modern)).toBe(classic));

  it.each([
    ['', ''],
    ['#/', ''],
    [`#/note/${encoded}`, `materials/notes/gh:${encoded}`],
    [`#/note/${LECTURE}`, `materials/notes/gh:${LECTURE}`],
    [`#/view/${encoded.replace('.md', '.pdf')}`, `materials/notes/gh:${encoded.replace('.md', '.pdf')}`],
    [`#/${encoded.split('/').slice(0, 2).join('/')}`, 'materials'],
    ['#/%D0%9C%D0%B0%D1%82/%D0%94%D0%9C', 'files/%D0%9C%D0%B0%D1%82/%D0%94%D0%9C'],
    ['#/schedule/2026-12-24', 'schedule?date=2026-12-24'],
    ['#/month/2026-12-24', 'schedule?view=month&date=2026-12-24'],
    ['#/homework', 'deadlines?tab=homework'],
    ['#/subject/%D0%94%D0%9C', 'subjects'],
    ['#/hedgehog', 'game'],
    ['#/settings?section=data', 'settings?section=data'],
    ['#/непонятно', ''],
  ])('классическая %s → новая %s', (classic, modern) => expect(address.toModern(classic)).toBe(modern));

  it('свой адрес не меняется: общей ссылке можно дать адрес любой из версий', () => {
    for (const own of [`materials/notes/gh:${encoded}?at=x`, 'subjects/dm/exam', 'tasks', 'rating', 'materials?tab=files', 'schedule?view=week'])
      expect(address.toModern(`#/${own}`)).toBe(own);
  });

  it('новая версия запоминается сразу, а заход на классику по старой закладке выбором не считается', () => {
    open('classic');
    expect(localStorage.getItem('m3102:version')).toBeNull();
    open('modern');
    expect(localStorage.getItem('m3102:version')).toBe('modern');
  });
});
