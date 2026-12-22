// @vitest-environment jsdom
import * as lucide from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { icons } from '../../ice/icons.js';
import { draw, NAMES, nameOf } from './liveIcons';

describe('живые иконки', () => {
  it('у каждой иконки сайта из списка есть рисунок в наборе', () => {
    for (const [icon, name] of Object.entries(NAMES)) {
      expect(lucide, `нет такой иконки lucide: ${icon}`).toHaveProperty(icon);
      expect(icons, `нет рисунка: ${name}`).toHaveProperty(name);
    }
  });

  it('движется то, что нарисовано: у каждой части с движением есть своя линия', () => {
    for (const name of Object.values(NAMES)) {
      const [shapes, motion] = icons[name] as [string, Record<string, object>];
      const parts = [...shapes.matchAll(/data-m="([^"]+)"/g)].map((match) => match[1]);
      expect(parts.length, name).toBeGreaterThan(0);
      if (name.startsWith('site-')) expect(Object.keys(motion).sort(), name).toEqual([...new Set(parts)].sort());
    }
  });

  it('рисунок отдаётся без обёртки, незнакомая иконка остаётся как есть', () => {
    expect(draw('home')).toMatch(/^<svg class="ice-icon"/);
    expect(nameOf('House')).toBe('home');
    expect(nameOf('НетТакой')).toBeUndefined();
    expect(nameOf(undefined)).toBeUndefined();
  });
});
