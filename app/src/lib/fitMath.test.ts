// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { allowBreaks, fitScale, MIN_SCALE, splitStatements } from './fitMath';

describe('fitScale', () => {
  it('помещается — размер не трогаем', () => {
    expect(fitScale(300, 358)).toBe(1);
    expect(fitScale(358, 358)).toBe(1);
  });

  it('чуть шире колонки — уменьшаем ровно до её ширины', () => {
    expect(fitScale(400, 300)).toBeCloseTo(0.75);
  });

  it('сильно шире — не мельче порога, остальное пусть прокручивается', () => {
    expect(fitScale(1000, 300)).toBe(MIN_SCALE);
  });

  it('свой нижний предел — чтобы узнать, насколько формула шире на самом деле', () => {
    expect(fitScale(1000, 300, 0)).toBeCloseTo(0.3);
  });

  it('без размеров (скрытый блок, jsdom) — ничего не делаем', () => {
    expect(fitScale(0, 300)).toBe(1);
    expect(fitScale(500, 0)).toBe(1);
    expect(fitScale(Number.NaN, 300)).toBe(1);
  });
});

it('allowBreaks — перенос только после знаков, по одному разу и не в конце формулы', () => {
  const katex = document.createElement('span');
  const base = (sign: string) => `<span class="base"><i class="mord"></i><i class="${sign}"></i><i class="mspace"></i></span>`;
  katex.innerHTML = `<span class="katex-html">${base('mbin')}${base('mrel')}${base('mrel')}</span>`;
  const row = () => [...katex.firstElementChild!.children].map((part) => part.tagName).join(' ');
  allowBreaks(katex, '.mrel');
  expect(row()).toBe('SPAN SPAN WBR SPAN');
  allowBreaks(katex, '.mrel, .mbin');
  expect(row()).toBe('SPAN WBR SPAN WBR SPAN');
});

it('splitStatements — разрыв на большом промежутке, но не после обычной запятой и не вокруг «⟺»', () => {
  const katex = document.createElement('span');
  const comma = (gap: string) => `<i class="mpunct">,</i><i class="mspace" style="margin-right:${gap}"></i><i class="mord">x</i>`;
  const iff = '<i class="mspace" style="margin-right:1em"></i><i class="mrel">⟺</i><i class="mspace" style="margin-right:1em"></i>';
  katex.innerHTML = `<span class="katex-html"><span class="base">${comma('0.1667em')}${comma('2em')}${iff}</span><span class="base"><i class="mord">y</i></span></span>`;
  splitStatements(katex);
  expect(katex.querySelectorAll('br')).toHaveLength(1);
  expect(katex.querySelector<HTMLElement>('[data-gap]')?.style.marginRight).toBe('2em');
});
