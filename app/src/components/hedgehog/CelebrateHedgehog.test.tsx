// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CLEARED_EVENT } from '../../lib/celebrate';
import { CelebrateHedgehog } from './CelebrateHedgehog';

const cleared = () => act(async () => void dispatchEvent(new Event(CLEARED_EVENT, { cancelable: true })));

it('выглядывает, когда закрыт весь список, но не вторым: если радуется ёжик главной, остаётся в стороне', async () => {
  render(<CelebrateHedgehog />);
  // Слушатель главной может встать и позже этого — порядок не важен
  const mine = (event: Event) => event.preventDefault();
  addEventListener(CLEARED_EVENT, mine);
  await cleared();
  expect(screen.queryByRole('status')).toBeNull();
  removeEventListener(CLEARED_EVENT, mine);
  await cleared();
  expect(screen.getByRole('status')).toBeTruthy();
});
