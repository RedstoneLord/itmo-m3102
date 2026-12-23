// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '../Modal';
import { Dropdown } from './Dropdown';

const OPTIONS = Array.from({ length: 30 }, (_, index) => ({ value: `v${index}`, label: `Вариант ${index}` }));

describe('Dropdown', () => {
  it('меню закрывает только прокрутка, которая увела кнопку', async () => {
    render(<Dropdown options={OPTIONS} value="" onChange={() => {}} placeholder="Выбрать" />);
    fireEvent.click(screen.getByRole('button', { name: /Выбрать/ }));
    const option = screen.getByRole('option', { name: 'Вариант 0' });
    fireEvent.scroll(option.parentElement!);
    fireEvent.scroll(document); // запоздалое событие: кнопка на месте
    await new Promise((resolve) => setTimeout(resolve, 500)); // дать закрытию (анимации) отработать, если оно случилось
    expect(screen.queryByRole('option', { name: 'Вариант 0' })).not.toBeNull();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -40, 100, 40));
    fireEvent.scroll(document);
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Вариант 0' })).toBeNull());
    vi.restoreAllMocks();
  });

  it('Esc в окне закрывает сначала список, и только потом окно', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Окно">
        <Dropdown options={OPTIONS} value="" onChange={() => {}} placeholder="Выбрать" />
      </Modal>,
    );
    const trigger = screen.getByRole('button', { name: /Выбрать/ });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('option', { name: 'Вариант 0' }), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Вариант 0' })).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
