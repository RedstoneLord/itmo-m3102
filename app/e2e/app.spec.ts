import { expect, test, type Page } from '@playwright/test';
import { mockGithub, NOTE_MD, NOTE_PDF, PDF_PAGES } from './github';

const noteUrl = (path: string) => `#/materials/notes/${encodeURIComponent(`gh:${path}`)}`;

test.beforeEach(async ({ page }) => {
  // Четверг 1 октября 2026, полдень: в расписании по умолчанию есть пары
  await page.clock.setFixedTime(new Date('2026-10-01T12:00:00+03:00'));
  await mockGithub(page);
  // Хранилище пустое — без этого поверх каждой страницы встало бы окно «первого входа» (его проверяет first-run.spec.ts);
  // запись только если настроек ещё нет, иначе перезагрузка затёрла бы то, что тест выбрал
  await page.addInitScript(() => {
    if (!localStorage.getItem('m3102:settings')) localStorage.setItem('m3102:settings', JSON.stringify({ state: { onboarded: true }, version: 7 }));
    if (!localStorage.getItem('m3102:me')) localStorage.setItem('m3102:me', JSON.stringify({ state: { login: null, guest: true }, version: 2 }));
  });
});

/** Открыть страницу и дождаться первой синхронизации с (подменённым) GitHub */
async function openSynced(page: Page, path = './') {
  await page.goto(path);
  await page.waitForFunction(() => localStorage.getItem('m3102:last-sync') !== null);
}

test('с главной предмет открывается сразу', async ({ page }) => {
  await openSynced(page);
  const link = page.locator('a[href="#/subjects/dm"]').first();
  await link.hover();
  // Время меряем в самой странице, от клика до нового заголовка: часы теста врут под нагрузкой (параллельные тесты)
  const opened = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let clicked = 0;
        document.addEventListener('click', () => (clicked = performance.now()), { capture: true, once: true });
        const observer = new MutationObserver(() => {
          if (!clicked || !document.querySelector('main h1')?.textContent?.includes('Дискретная математика')) return;
          observer.disconnect();
          resolve(performance.now() - clicked);
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }),
  );
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Дискретная математика' })).toBeVisible();
  // Раньше переход с анимацией заголовка висел ~2 с; сейчас ~80 мс (под нагрузкой параллельных тестов — до ~0,5 с)
  expect(await opened).toBeLessThan(1000);
});

test('поиск находит слово в тексте конспекта и открывает его', async ({ page }) => {
  await openSynced(page);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('зюзюка');
  await expect(page.getByRole('dialog').getByRole('option', { name: /Графы/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: /Графы/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Степени' })).toBeVisible();
});

test('«Для ИИ»: ссылка на предмет копируется и ведёт на готовый файл со всеми конспектами', async ({ page }) => {
  // Настоящий буфер обмена зависит от разрешений и фокуса браузера — подменяем запись и смотрим, что в неё передали
  await page.addInitScript(() => {
    Object.assign(window, { copied: [] as string[] });
    navigator.clipboard.writeText = async (text) => void (window as unknown as { copied: string[] }).copied.push(text);
  });
  await openSynced(page, './#/subjects/dm');
  await page.getByRole('button', { name: 'Для ИИ' }).click();
  const copied = () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);

  // Весь файл одной ссылкой
  await page.getByRole('menuitem', { name: 'Скопировать ссылку на весь файл' }).click();
  // Адрес всегда опубликованного сайта группы; а сам файл, который по нему будет лежать, собран в наш сайт и отдаётся рядом: смотрим его
  expect((await copied())[0]).toBe('https://redstonelord.github.io/itmo-m3102/app/ai/dm.md');
  const file = await page.request.get(new URL('ai/dm.md', page.url()).href);
  expect(file.ok()).toBe(true);
  const text = await file.text();
  expect(text).toContain('# Дискретная математика — все материалы');
  // В шапке — когда собрано, с временем по Москве
  expect(text).toMatch(/\(ИТМО\) \d+ \S+, \d{2}:\d{2} МСК\./);

  // По частям: оглавление маленькое и ведёт на файлы конспектов — ИИ открывает только нужные, а не обрезает сотни тысяч токенов
  // Следующее открытие ждёт завершения обратной связи от копирования.
  await expect(page.getByRole('button', { name: 'Для ИИ', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Для ИИ', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Скопировать ссылку — по частям' }).click();
  expect((await copied())[1]).toBe('https://redstonelord.github.io/itmo-m3102/app/ai/dm/index.md');
  const index = await (await page.request.get(new URL('ai/dm/index.md', page.url()).href)).text();
  expect(index).toContain('# Дискретная математика — оглавление (читать по частям)');
  expect(index.length).toBeLessThan(text.length / 5);
  const part = await page.request.get(new URL('ai/dm/01.md', page.url()).href);
  expect(part.ok()).toBe(true);
  expect(await part.text()).toContain('# Дискретная математика — ');
});

test('неделя расписания — сеткой по часам', async ({ page }) => {
  // Первое открытие стартует со снимка данных группы и потом меняет расписание на синхронизированное — ждём, пока оно устоится
  await openSynced(page, './#/schedule?date=2026-10-01');
  const card = page.getByText('09:50–11:20').first();
  await expect(card).toBeVisible();
  // Высота карточки — длительность пары (90 мин), а не высота текста
  expect((await card.locator('xpath=../..').boundingBox())?.height).toBeGreaterThan(90);
});

test('календарь — месяц расписания: старый адрес открывает месяц, нажатие на число — день', async ({ page }) => {
  await page.goto('./#/calendar');
  await expect(page).toHaveURL(/#\/schedule\?view=month$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Расписание' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Месяц' })).toBeChecked();
  await expect(page.getByText('Октябрь 2026')).toBeVisible();
  await page.getByRole('button', { name: '15', exact: true }).click();
  await expect(page).toHaveURL(/view=day/);
  await expect(page.getByRole('radio', { name: 'День' })).toBeChecked();
});

test('отметки из классической версии подхватываются сами, её ключи не меняются', async ({ page }) => {
  await page.goto('./#/today');
  const classic = {
    hw: JSON.stringify({ 'hw-1': '2026-10-08T23:00:52.587Z', 'hw-2': null }),
    plan: JSON.stringify({ tasks: [], done: { 'deadline:dm-hw': true, 'deadline:op-lab1': false } }),
  };
  await page.evaluate((marks) => {
    localStorage.setItem('m3102-hw-done-v1', marks.hw);
    localStorage.setItem('m3102-study-plan-v1', marks.plan);
  }, classic);
  await page.reload();

  // Без кнопок и превью: выполненное в классической уже отмечено здесь
  await expect
    .poll(() =>
      page.evaluate(() => ({
        homework: JSON.parse(localStorage.getItem('m3102:homework') ?? '{}').state?.done,
        deadlines: JSON.parse(localStorage.getItem('m3102:group') ?? '{}').state?.deadlinesDone,
      })),
    )
    .toEqual({ homework: { 'hw-1': '2026-10-08T23:00:52.587Z' }, deadlines: { 'dm-hw': true } });

  const stored = await page.evaluate(() => ({ hw: localStorage.getItem('m3102-hw-done-v1'), plan: localStorage.getItem('m3102-study-plan-v1') }));
  expect(stored.hw).toBe(classic.hw);
  expect(stored.plan).toBe(classic.plan);
});

/** GitHub (заглушки из mockGithub) отвечает, только когда вызвали release() — так видно, что на экране, пока данных ещё нет */
async function holdGithub(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  for (const pattern of ['https://api.github.com/**', 'https://raw.githubusercontent.com/**']) {
    await page.route(pattern, async (route) => {
      await gate;
      await route.fallback();
    });
  }
  return release;
}

test('холодный старт: пока GitHub не ответил, нет ложных «пусто» и нулей — скелетоны и прочерки', async ({ page }) => {
  const release = await holdGithub(page);
  const go = (hash: string) => page.evaluate((value) => (location.hash = value), hash);

  await page.goto('./#/today');
  await expect(page.getByLabel('Загружаем дедлайны')).toBeAttached();
  await expect(page.getByLabel('Загружаем задания')).toBeAttached();
  await expect(page.getByLabel('Загружаем конспекты')).toBeAttached();
  // Полка конспектов на главной: места предметов уже есть, вместо числа — прочерк
  const shelf = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Конспекты', exact: true }) });
  await expect(shelf.getByText('—', { exact: true })).toBeVisible();
  await expect(page.getByText(/^0 конспектов$/)).toHaveCount(0);
  for (const text of ['Сроков пока нет', 'Актуальных заданий пока нет', 'Пока нет конспектов']) await expect(page.getByText(text)).toHaveCount(0);

  await go('#/deadlines');
  await expect(page.getByLabel('Загружаем дедлайны')).toBeAttached();
  await expect(page.getByText('Дедлайнов пока нет')).toHaveCount(0);

  // На корне «Материалов» — список предметов: вместо числа конспектов прочерк
  await go('#/materials');
  await expect(page.getByText('—', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Пока нет конспектов')).toHaveCount(0);
  await expect(page.getByText(/^0 конспектов$/)).toHaveCount(0);

  await go('#/subjects/dm');
  await expect(page.getByRole('heading', { level: 1, name: 'Дискретная математика' })).toBeVisible();
  await expect(page.getByLabel('Загружаем конспекты')).toBeAttached();
  for (const text of ['Конспектов пока нет', 'Тестов пока нет', 'Сроков нет', 'Нет дедлайнов']) await expect(page.getByText(text)).toHaveCount(0);

  // GitHub ответил — теперь «пусто» настоящее (в заглушке нет сроков и ДЗ), конспектов два
  release();
  await page.waitForFunction(() => localStorage.getItem('m3102:last-sync') !== null);
  await go('#/today');
  await expect(page.getByText('Сроков пока нет.')).toBeVisible();
  await expect(page.getByText('Актуальных заданий пока нет.')).toBeVisible();
  await expect(shelf.getByText('2 конспекта', { exact: true })).toBeVisible();
});

test('со старыми данными видна дата последнего обновления, пока идёт новая синхронизация', async ({ page }) => {
  await openSynced(page);
  // Прошлая удачная синхронизация была вчера в 09:30 (часы теста — 1 октября, полдень): автосинхронизация стартует заново
  await page.evaluate(() => localStorage.setItem('m3102:last-sync', String(new Date('2026-09-30T09:30:00+03:00').getTime())));
  const release = await holdGithub(page);
  await page.reload();

  // Сохранённое показано сразу, без скелетонов, с датой и пометкой об обновлении
  await expect(page.getByText(/Данные от 30 .+, 09:30 · обновляем…/)).toBeVisible();
  await expect(page.getByText('Сроков пока нет.')).toBeVisible();
  await expect(page.getByLabel('Загружаем дедлайны')).toHaveCount(0);

  release();
  await expect(page.getByText(/Обновлено 1 .+, 12:00/)).toBeVisible();
});

test('стиль «Liquid Glass» включается из меню «Оформление», переживает перезагрузку, Minimalism его выключает', async ({ page }) => {
  await openSynced(page);
  const root = page.locator('html');
  // Боковая панель: обычные карточки не размывают фон ни в одном стиле, а панели на пейзаже — стекло почти везде
  const side = page.locator('.ice-side');
  await expect(root).toHaveAttribute('data-style', 'aurora');
  await expect(side).toHaveCSS('backdrop-filter', 'none');

  await page.getByRole('button', { name: 'Оформление' }).click();
  await page.getByRole('menuitemradio', { name: 'Liquid Glass' }).click();
  await expect(root).toHaveAttribute('data-style', 'glass');
  // Стекло — это размытие под панелью и слой света за страницей
  await expect(side).toHaveCSS('backdrop-filter', /blur/);
  await expect(page.locator('.aurora')).toBeVisible();

  await page.reload();
  await expect(root).toHaveAttribute('data-style', 'glass');

  await page.getByRole('button', { name: 'Оформление' }).click();
  await page.getByRole('menuitemradio', { name: 'Minimalism' }).click();
  await expect(root).toHaveAttribute('data-aurora', 'off');
  await expect(side).toHaveCSS('backdrop-filter', 'none');
});

test('PDF: страницы под тему сайта, тёмные по кнопке, «Продолжить» с прошлого места', async ({ page }) => {
  // По умолчанию страницы PDF следуют теме сайта: в тёмной — сразу тёмные
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(`./${noteUrl(NOTE_PDF)}`);
  const canvases = page.locator('canvas[data-page]');
  await expect(canvases).toHaveCount(PDF_PAGES);
  await expect(canvases.first()).toHaveCSS('filter', /invert/);

  // В светлой — светлые, а кнопка включает тёмные
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Тёмные страницы' }).click();
  await expect(canvases).toHaveCount(PDF_PAGES);
  await expect(canvases.first()).toHaveCSS('filter', /invert/);

  await canvases.nth(4).scrollIntoViewIfNeeded();
  await expect(page.getByText(`5 / ${PDF_PAGES}`)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /5 стр/ }).click();
  await expect(page.getByText(`5 / ${PDF_PAGES}`)).toBeVisible();
});

test('без сети сайт открывается из кеша', async ({ page, context }) => {
  await page.goto(`./${noteUrl(NOTE_MD)}`);
  await expect(page.getByRole('heading', { name: 'Определение' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Определение' })).toBeVisible();
});

test('переключатель стиля: на классический сайт (корень адреса) и обратно в приложение, слой перехода не застревает', async ({ page }) => {
  // Классический сайт в сборке есть, но он ходит в сеть (библиотеки, GitHub) — подменяем его корневую страницу, остальное настоящее
  await page.route(
    (url) => url.pathname === '/',
    (route) =>
      route.request().method() === 'HEAD'
        ? route.fulfill({ status: 200 })
        : route.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: '<!doctype html><html data-site-style="classic"><head><meta charset="utf-8"><script src="./switch/site-switch.js" charset="utf-8"></script></head><body><h1>Классический сайт</h1></body></html>',
          }),
  );
  await openSynced(page);
  await page.getByRole('link', { name: 'Классическая версия' }).first().click();
  await expect(page).toHaveURL(new URL('../', test.info().project.use.baseURL).href);
  // В классическом оформлении та же кнопка рисуется скриптом; слой перехода после прихода убирается
  const back = page.locator('[data-site-switch]');
  await expect(back).toHaveText('Новая версия');
  await expect(page.locator('[data-site-veil]')).toHaveCount(0, { timeout: 5000 });
  await back.click();
  await expect(page).toHaveURL(/\/app\/(#.*)?$/);
  await expect(page.getByRole('link', { name: 'Классическая версия' }).first()).toBeVisible();
  await expect(page.locator('[data-site-veil]')).toHaveCount(0, { timeout: 5000 });
});

test('главная: вид выбирается в «Настроить главную» и запоминается', async ({ page }) => {
  await openSynced(page);
  await page.getByRole('button', { name: 'Настроить главную' }).click();
  await page.getByRole('radio', { name: 'Дневник' }).click();
  // Пары и задания дневник показывает сам — в списке блоков их больше нет
  await expect(page.getByRole('list', { name: 'Блоки главной' })).not.toContainText('Пары на сегодня');
  await page.getByRole('button', { name: 'Готово' }).click();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Понедельник' })).toBeVisible();
  const week = await page.getByRole('heading', { level: 1 }).textContent();
  await page.getByRole('button', { name: 'Следующая неделя' }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(week!);
  await page.getByRole('button', { name: 'Эта неделя' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(week!);

  await page.getByRole('button', { name: 'Настроить главную' }).click();
  await page.getByRole('radio', { name: 'День' }).click();
  await page.getByRole('button', { name: 'Готово' }).click();
  await expect(page.getByRole('region', { name: 'Сдать' })).toBeVisible();
});

test('телефон: свайп листает дни, страницы не шире экрана @phone', async ({ page }) => {
  await page.goto('./#/schedule?date=2026-10-01');
  const selected = page.getByRole('tab', { selected: true });
  await expect(selected).toContainText('1');
  await page.evaluate(() => {
    const area = document.querySelector('[class*="swipe"]')!;
    const touch = (x: number) => new Touch({ identifier: 1, target: area, clientX: x, clientY: 400 });
    area.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(300)], changedTouches: [touch(300)], bubbles: true }));
    area.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [touch(100)], bubbles: true }));
  });
  await expect(page.getByRole('tab', { selected: true })).toContainText('2');

  for (const path of [
    './',
    './#/schedule',
    './#/materials',
    './#/subjects',
    './#/calendar',
    './#/schedule?view=month',
    './#/homework',
    `./${noteUrl(NOTE_MD)}`,
  ]) {
    await page.goto(path);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test('телефон: панель — Главная, Расписание, Материалы, Дедлайны, Ещё; ДЗ — вкладка дедлайнов @phone', async ({ page }) => {
  await page.goto('./#/deadlines');
  const bar = page.getByRole('navigation', { name: 'Основное меню' });
  await expect(bar.getByRole('link')).toHaveText(['Главная', 'Расписание', 'Материалы', 'Дедлайны', 'Ещё']);
  await expect(bar.getByRole('link', { name: 'Дедлайны' })).toHaveAttribute('aria-current', 'page');

  // Старый адрес ДЗ открывает вкладку «Домашние задания»; в панели по-прежнему «Дедлайны»
  await page.goto('./#/homework');
  await expect(page).toHaveURL(/#\/deadlines\?tab=homework$/);
  await expect(page.getByRole('tab', { name: /Домашние задания/, selected: true })).toBeVisible();
  await expect(bar.getByRole('link', { name: 'Дедлайны' })).toHaveAttribute('aria-current', 'page');

  // Вложенный адрес подсвечивает «Материалы»
  await openSynced(page, `./${noteUrl(NOTE_MD)}`);
  await expect(bar.getByRole('link', { name: 'Материалы' })).toHaveAttribute('aria-current', 'page');

  // «Главная» — вкладка; логотип в шапке ведёт туда же
  await page.locator('header').getByRole('link', { name: 'М3102 — главная' }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(bar.getByRole('link', { name: 'Главная' })).toHaveAttribute('aria-current', 'page');
  // «Ещё» — остальные разделы; Главной там уже нет
  await bar.getByRole('link', { name: /^Ещё/ }).click();
  await expect(page.locator('main ul a').first()).toHaveText('Учебный план');
});
