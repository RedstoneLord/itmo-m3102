import { describe, expect, it } from 'vitest';
import { siblingNote } from './WikiLink';

describe('ссылка на соседний конспект', () => {
  const from = 'Конспекты/ОП/Лекция_7/Рюкзак.md';
  it('считается от папки текущего', () => {
    expect(siblingNote('Профиль.md', from)).toBe('Конспекты/ОП/Лекция_7/Профиль');
    expect(siblingNote('../%D0%9B_8/%D0%90.md#x', from)).toBe('Конспекты/ОП/Л_8/А');
  });
  it('адреса сайтов, якоря и другие файлы не трогает', () => {
    for (const href of ['https://example.com/a.md', '#раздел', '/a.md', 'mailto:a@b.md', 'схема.png', undefined])
      expect(siblingNote(href, from)).toBeNull();
    expect(siblingNote('Профиль.md', undefined)).toBeNull();
  });
});
