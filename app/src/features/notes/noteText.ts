export interface NoteLine {
  kind: 'text' | 'item' | 'head' | 'gap';
  text: string;
}

/** Текст заметки построчно, как он лёг на лист: «- пункт» — точкой, «# заголовок» — крупнее. Пустые строки подряд — одним пробелом */
export function noteLines(content: string, limit: number): NoteLine[] {
  const lines: NoteLine[] = [];
  for (const raw of content.split('\n')) {
    const text = raw.trim();
    if (!text) {
      if (lines.length && lines.at(-1)!.kind !== 'gap') lines.push({ kind: 'gap', text: '' });
      continue;
    }
    const [, mark, rest] = /^([-*•]|#{1,6})\s+(.*)$/.exec(text) ?? [];
    lines.push(mark ? { kind: mark.startsWith('#') ? 'head' : 'item', text: rest! } : { kind: 'text', text });
    if (lines.length >= limit) break;
  }
  return lines;
}
