// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseStudyDiagram } from './player';
import { studyTypes } from './source';
import { StudyDiagram } from './StudyDiagram';

const frame = (container: HTMLElement) => container.querySelector('[data-study-current]')!;

describe('схема в приложении', () => {
  it('сцена: открытая панель не сбрасывает поворот, «Сбросить вид» возвращает и плоскость', () => {
    const { container } = render(<StudyDiagram model={parseStudyDiagram('geometry3d', studyTypes.geometry3d.template)} />);
    const initial = frame(container).innerHTML;
    fireEvent.click(screen.getByRole('button', { name: 'Вид сцены' }));
    fireEvent.click(screen.getByRole('button', { name: 'Повернуть влево' }));
    const turned = frame(container).innerHTML;
    expect(turned).not.toBe(initial);

    const plane = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Плоскость' });
    fireEvent.click(plane);
    expect(plane.checked).toBe(false);
    expect(frame(container).querySelector('polygon')).toBeNull();

    // Вторая панель закрывает первую, рисунок остаётся как был
    const before = frame(container).innerHTML;
    fireEvent.click(screen.getByRole('button', { name: 'Координаты' }));
    expect(screen.queryByRole('button', { name: 'Повернуть влево' })).toBeNull();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(frame(container).innerHTML).toBe(before);

    fireEvent.click(screen.getByRole('button', { name: 'Сбросить вид' }));
    expect(plane.checked).toBe(true);
    expect(frame(container).innerHTML).toBe(initial);
  });

  it('матрица: шаг виден у бегунка, на краях кнопки выключены', () => {
    render(<StudyDiagram model={parseStudyDiagram('matrix', studyTypes.matrix.template)} />);
    const last = Number(screen.getByRole('slider').getAttribute('max'));
    expect(screen.getByRole('button', { name: 'Назад' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText(`0 из ${last}`)).toBeTruthy();
    for (let step = 0; step < last; step++) fireEvent.click(screen.getByRole('button', { name: 'Далее' }));
    expect(screen.getByText(`${last} из ${last}`)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Далее' }).getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'С начала' }));
    expect(screen.getByText(`0 из ${last}`)).toBeTruthy();
  });
});
