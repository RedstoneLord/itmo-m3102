import { expect, test } from '@playwright/test';
import { mockGithub, NOTE_MD } from './github';

/**
 * Живой ли сайт. Только эти сценарии останавливают публикацию (deploy-pages.yml), поэтому здесь — самое главное и ничего,
 * что зависит от вида, текста кнопок или файлов группы. Остальные тесты гоняет checks.yml: он предупреждает, но не держит.
 */
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-01T12:00:00+03:00'));
  await mockGithub(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('m3102:settings')) localStorage.setItem('m3102:settings', JSON.stringify({ state: { onboarded: true }, version: 7 }));
    if (!localStorage.getItem('m3102:me')) localStorage.setItem('m3102:me', JSON.stringify({ state: { login: null, guest: true }, version: 2 }));
  });
});

const note = NOTE_MD.split('/').map(encodeURIComponent).join('/');
const lecture = `#/materials/notes/gh:${note}`;

for (const [name, path] of [
  ['главная', './'],
  ['расписание', './#/schedule'],
  ['материалы', './#/materials'],
  ['дедлайны', './#/deadlines'],
] as const)
  test(`открывается ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

test('открывается конспект', async ({ page }) => {
  await page.goto(`./${lecture}`);
  await expect(page.getByText('Граф — это пара множеств')).toBeVisible();
});

test('открывается классическая версия', async ({ page }) => {
  await page.goto('../');
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('#content')).not.toBeEmpty();
});

test('общая ссылка: новому человеку — новая версия, выбравшему классику — классика, конспект открывается тот же', async ({ page }) => {
  await page.goto(`./go/#/note/${note}`);
  await expect(page).toHaveURL(/\/app\/#\/materials\/notes\/gh:/);
  await expect(page.getByText('Граф — это пара множеств')).toBeVisible();

  // Кнопка в шапке: та же лекция в классике, и выбор запомнен
  await page.getByRole('link', { name: 'Классическая версия' }).first().click();
  await expect(page).toHaveURL(new RegExp(`${new URL('../', test.info().project.use.baseURL).pathname}#/note/`));
  await page.goto(`./go/${lecture}`);
  await expect(page).toHaveURL(new RegExp(`${new URL('../', test.info().project.use.baseURL).pathname}#/note/`));

  await page.locator('[data-site-switch]').click();
  await expect(page).toHaveURL(/\/app\/#\/materials\/notes\/gh:/);
  await page.goto('./go/');
  await expect(page).toHaveURL(/\/app\/(#\/today)?$/);
});
