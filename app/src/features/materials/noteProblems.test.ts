// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { noteProblems } from './noteProblems';

const PATH = 'Конспекты/ДМ/Лекция_1/Графы.md';
const check = (text: string) => noteProblems(PATH, text, (path) => path === 'Конспекты/ДМ/Лекция_1/Деревья.md');

describe('проверка конспекта', () => {
  it('исправный текст: формулы, схема, тест и ссылки — без замечаний', () => {
    expect(
      check(
        '# Графы\n\n$\\alpha \\vee \\beta$ и [деревья](%D0%94%D0%B5%D1%80%D0%B5%D0%B2%D1%8C%D1%8F.md), [сайт](https://example.com)\n\n```graph\nA -- B\n```\n\n$$\nx^2\n$$',
      ),
    ).toEqual([]);
  });

  it('называет строку и причину', () => {
    const problems = check(
      [
        '# Графы',
        '',
        'Формула $\\frac{1$ не закрыта',
        '',
        '```diagram',
        'flowchart TD',
        'A --> B',
        '```',
        '',
        '[файл](file:///home/me/a.md)',
        '',
        '![схема](нет.png)',
      ].join('\n'),
    );
    expect(problems.map((problem) => problem.line)).toEqual([3, 6, 10, 12]);
    expect(problems[1]!.text).toContain('mermaid');
    expect(problems[2]!.text).toContain('чужой компьютер');
  });

  it('съеденное начало команды — одно понятное замечание, а не ошибка KaTeX', () => {
    expect(check('Если $\u0007lpha_n \\ne 0$')).toEqual([{ line: 1, text: 'Невидимый символ вместо начала команды: «Если $␣lpha_n \\ne 0$»' }]);
  });
});
