// @vitest-environment jsdom
import * as lucide from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { icons } from '../../ice/icons.js';
import { draw, MOVES, NAMES, nameOf, nodesOf } from './liveIcons';

const all = lucide as unknown as Record<string, LucideIcon>;
const sources = import.meta.glob<string>(['../../**/*.{ts,tsx}', '!../../**/*.test.*'], { query: '?raw', import: 'default', eager: true });
/** Кружок загрузки крутится сам, без курсора */
const SPINNERS = ['LoaderCircle', 'Loader2'];
/** Знаки у слов — галочка, замок, клавиша со стрелкой: наводить там не на что. Первыми в кнопке или ссылке и они живые */
const SIGNS = ['ArrowLeft', 'ArrowRight', 'Check', 'Clock', 'GitBranch', 'Link2', 'Lock', 'MapPin', 'Search', 'Trophy', 'User', 'Users', 'X'];

describe('живые иконки', () => {
  it('у каждой иконки сайта из списка есть рисунок в наборе', () => {
    for (const [icon, name] of Object.entries(NAMES)) {
      expect(lucide, `нет такой иконки lucide: ${icon}`).toHaveProperty(icon);
      expect(icons, `нет рисунка: ${name}`).toHaveProperty(name);
    }
  });

  it('ни одна иконка сайта не осталась неподвижной', () => {
    const used = Object.values(sources).flatMap((text) =>
      [...text.matchAll(/import \{([^}]*)\} from 'lucide-react'/g)].flatMap((match) =>
        match[1]!
          .split(',')
          .map((item) => item.trim().split(' as ')[0]!)
          .filter((item) => item && !item.startsWith('type ')),
      ),
    );
    expect(used.length).toBeGreaterThan(100);
    const still = [...new Set(used)].filter(
      (icon) => /^[A-Z]/.test(icon) && !SPINNERS.includes(icon) && !/^Lucide/.test(icon) && !nameOf(all[icon]!),
    );
    expect(still).toEqual([]);
  });

  it('иконка с движением не вставлена обычной: так она стоит неподвижно', () => {
    // Стрелку раскрытия поворачивает само меню
    const live = [...Object.keys(NAMES), ...Object.keys(MOVES)].filter((icon) => icon !== 'ChevronDown');
    const still = Object.entries(sources).flatMap(([file, text]) => {
      const imported = [...text.matchAll(/import \{([^}]*)\} from 'lucide-react'/g)].flatMap((match) =>
        match[1]!.split(',').map((item) => item.trim()),
      );
      return live
        .filter((icon) => imported.includes(icon))
        .filter((icon) => new RegExp(SIGNS.includes(icon) ? `<(?:Button|button|Link|a)\\b[^<]*>\\s*<${icon}[\\s/]` : `<${icon}[\\s/]`).test(text))
        .map((icon) => `${file}: ${icon}`);
    });
    expect(still).toEqual([]);
  });

  it('своё движение попадает в линии рисунка, и ни одна линия не теряется', () => {
    for (const [icon, moves] of Object.entries(MOVES)) {
      const nodes = nodesOf(all[icon]!);
      const parts = moves.flatMap(([indexes]) => indexes);
      expect(new Set(parts).size, icon).toBe(parts.length);
      expect(Math.max(...parts), icon).toBeLessThan(nodes.length);
      // Дорисовывать по длине умеет только сама линия, а не группа
      for (const [indexes, motion] of moves) if ('draw' in motion) expect(indexes, icon).toHaveLength(1);
      const box = document.createElement('div');
      box.innerHTML = draw(nameOf(all[icon]!)!);
      expect(box.querySelectorAll('svg :not(g)'), icon).toHaveLength(nodes.length);
      expect(box.querySelectorAll('[data-m]'), icon).toHaveLength(moves.length);
    }
  });

  it('рисунок отдаётся без обёртки, незнакомая иконка остаётся как есть', () => {
    expect(draw('home')).toMatch(/^<svg class="ice-icon"/);
    expect(nameOf(lucide.House)).toBe('home');
    expect(nameOf(lucide.LoaderCircle)).toBeUndefined();
  });
});
