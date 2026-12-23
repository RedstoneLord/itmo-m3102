import { expect, test, type Page } from '@playwright/test';

const apples = (page: Page) => page.getByRole('button', { name: /, перевес/ });
const say = (page: Page) => page.getByRole('status').filter({ hasText: /./ }).first();

/** Играет по правилам: место — по порядку чисел, поворот — по подсказке после намеренного промаха */
async function playOut(page: Page) {
  for (let move = 0; move < 60; move++) {
    if (await page.getByRole('button', { name: 'Ещё дерево' }).isVisible()) return;
    const slots = page.getByRole('button', { name: /^Повесить/ });
    const keys = (await apples(page).allTextContents()).map(Number);
    // Чей сейчас ход, видно по яблокам: места проявляются и гаснут плавно, и по ним в этот миг не понять
    if (await apples(page).first().isDisabled()) {
      const next = Number(/Повесить (\d+)/.exec((await slots.first().getAttribute('aria-label'))!)![1]);
      await slots.nth(keys.filter((key) => key < next).length).click();
      continue;
    }
    const hint = /(левый|правый) поворот вокруг (\d+)/.exec((await say(page).textContent()) ?? '');
    // Без подсказки жмём заведомо лишнее: у самой левой вершины слева поднимать нечего
    const [key, turn] = hint ? [Number(hint[2]), hint[1] === 'левый' ? 'влево' : 'вправо'] : [keys[0]!, 'вправо'];
    const apple = apples(page).filter({ hasText: new RegExp(`^${key}$`) });
    if ((await apple.getAttribute('aria-pressed')) !== 'true') await apple.click();
    await page.getByRole('button', { name: `Повернуть ${key} ${turn}` }).click();
  }
}

for (const name of ['«Равновесие»: партия до конца, рекорд остаётся', '«Равновесие» пальцем: партия до конца @phone'])
  test(name, async ({ page }) => {
    // Партия целиком, с анимацией каждого хода, — секунд двадцать пять даже на быстрой машине
    test.slow();
    await page.addInitScript(() => {
      if (!localStorage.getItem('m3102:settings')) localStorage.setItem('m3102:settings', JSON.stringify({ state: { onboarded: true }, version: 7 }));
    });
    await page.goto('./#/balance');
    await expect(page.getByRole('heading', { name: 'Равновесие' })).toBeVisible();
    await page
      .getByRole('button', { name: /^Повесить/ })
      .first()
      .waitFor();
    await playOut(page);
    await expect(page.getByText(/^Дерево ровное!|^Идеальное равновесие!/)).toBeVisible();
    await expect(apples(page)).toHaveCount(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await expect(page.getByText(/^Лучший на 8:/)).toBeVisible();
  });
