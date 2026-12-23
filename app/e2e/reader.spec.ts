import { expect, test, type Page } from '@playwright/test';
import { mockGithub, NOTE_MD } from './github';

/** Восемь разделов по двенадцать абзацев: есть куда прыгать и откуда возвращаться */
const text = Array.from(
  { length: 8 },
  (_, part) =>
    `## Раздел ${part + 1}\n\n` +
    Array.from({ length: 12 }, (_, line) => `Абзац ${part + 1}.${line + 1}. ${'Слова этого абзаца занимают несколько строк. '.repeat(4)}`).join(
      '\n\n',
    ),
).join('\n\n');

async function openNote(page: Page) {
  await mockGithub(page);
  await page
    .context()
    .route('https://raw.githubusercontent.com/**/*.md', (route) => route.fulfill({ body: text, contentType: 'text/plain; charset=utf-8' }));
  await page.addInitScript(() => {
    if (!localStorage.getItem('m3102:settings')) localStorage.setItem('m3102:settings', JSON.stringify({ state: { onboarded: true }, version: 7 }));
    localStorage.setItem('m3102:me', JSON.stringify({ state: { login: null, guest: true }, version: 2 }));
  });
  await page.goto(`./#/materials/notes/${encodeURIComponent(`gh:${NOTE_MD}`)}`);
  await expect(page.getByRole('heading', { name: 'Раздел 8' })).toBeAttached();
}

/** Абзац на трети экрана — там, где читают */
const atEye = (page: Page) =>
  page.evaluate(() => {
    const line = innerHeight * 0.3;
    const block = [...document.querySelectorAll('[data-lazy-layout] p')].find((item) => item.getBoundingClientRect().bottom > line);
    return block?.textContent?.slice(0, 10);
  });

const scrollToText = (page: Page, start: string) =>
  page.evaluate((prefix) => {
    const block = [...document.querySelectorAll('[data-lazy-layout] p')].find((item) => item.textContent?.startsWith(prefix))!;
    scrollBy(0, block.getBoundingClientRect().top - innerHeight * 0.3 + 10);
  }, start);

async function openContents(page: Page) {
  if (page.viewportSize()!.width < 1024) await page.getByRole('button', { name: 'Навигация по конспекту' }).click();
}

for (const tag of ['', ' @phone']) {
  test(`содержание: переход сразу, без проезда; «Вернуться к чтению» — к тому же абзацу${tag}`, async ({ page }) => {
    await openNote(page);
    await scrollToText(page, 'Абзац 2.5');
    await openContents(page);
    await page.getByRole('navigation', { name: 'Содержание' }).getByRole('button', { name: 'Раздел 7' }).click();
    // Уже в следующем кадре заголовок стоит под шапкой
    const top = await page.getByRole('heading', { name: 'Раздел 7' }).evaluate((heading) => heading.getBoundingClientRect().top);
    expect(top).toBeGreaterThan(40);
    expect(top).toBeLessThan(140);
    const back = page.getByRole('button', { name: 'Вернуться к чтению' });
    await back.click();
    expect(await atEye(page)).toBe('Абзац 2.5.');
    await expect(back).toHaveCount(0);
  });

  test(`место чтения: после обновления и «Продолжить» в «Материалах» — тот же абзац${tag}`, async ({ page }) => {
    await openNote(page);
    // Меньше четырёх секунд — открыл и закрыл, место не запоминается
    await page.waitForTimeout(4200);
    await scrollToText(page, 'Абзац 5.7');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('m3102:reading'))).toContain('Раздел 5');
    await page.reload();
    await expect.poll(() => atEye(page)).toBe('Абзац 5.7.');
    await page.goto('./#/materials');
    await page.getByRole('link', { name: /^Продолжить/ }).click();
    await expect.poll(() => atEye(page)).toBe('Абзац 5.7.');
  });
}

test('размер текста: меняется на месте и запоминается', async ({ page }) => {
  await openNote(page);
  await scrollToText(page, 'Абзац 4.3');
  const paragraph = page.locator('[data-lazy-layout] p').first();
  const size = () => paragraph.evaluate((item) => parseFloat(getComputedStyle(item).fontSize));
  const before = await size();
  await page.getByRole('button', { name: 'Размер текста' }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'Крупнее' }).click();
  await page.getByRole('button', { name: 'Крупнее' }).click();
  expect(await size()).toBeCloseTo(before * 1.2, 1);
  expect(await atEye(page)).toBe('Абзац 4.3.');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Как показывать текст' })).toHaveCount(0);
  await page.reload();
  await expect.poll(size).toBeCloseTo(before * 1.2, 1);
});

test('телефон: шапка и нижнее меню уезжают при чтении вниз и возвращаются при движении назад @phone', async ({ page }) => {
  await openNote(page);
  const slide = async (step: number) => {
    for (let i = 0; i < 8; i++) {
      await page.evaluate((y) => scrollBy(0, y), step);
      await page.waitForTimeout(20);
    }
  };
  const menu = page.getByRole('navigation', { name: 'Основное меню' });
  await slide(60);
  await expect(menu).not.toBeInViewport();
  await slide(-10);
  await expect(menu).toBeInViewport({ ratio: 0.9 });
});
