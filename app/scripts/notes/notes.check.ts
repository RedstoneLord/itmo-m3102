// Все конспекты группы: откроются ли на сайте формулы, схемы, тесты, картинки и ссылки. Запуск — `npm run notes`.
// На GitHub (.github/workflows/checks.yml) замечание видно прямо у строки файла. Публикацию сайта не останавливает.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { noteProblems } from '../../src/features/materials/noteProblems';

const ROOT = join(process.cwd(), '..');
const markdown = (folder: string): string[] =>
  readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? markdown(`${folder}/${entry.name}`) : entry.name.endsWith('.md') ? [`${folder}/${entry.name}`] : [],
  );
/** Служебные команды GitHub: https://docs.github.com/actions/using-workflows/workflow-commands-for-github-actions */
const escape = (text: string) => text.replace(/%/g, '%25').replace(/\r?\n/g, '%0A');

it('конспекты открываются без ошибок', () => {
  const files = markdown('Конспекты');
  const found = files.flatMap((file) =>
    noteProblems(file, readFileSync(join(ROOT, file), 'utf8'), (path) => existsSync(join(ROOT, path))).map((problem) => ({ file, ...problem })),
  );
  const lines = found.map(({ file, line, text }) =>
    process.env.GITHUB_ACTIONS ? `::error file=${file},line=${line}::${escape(text)}` : `${file}:${line}\n  ${text}`,
  );
  process.stdout.write(`${lines.join('\n')}\n${files.length} конспектов, замечаний: ${found.length}\n`);
  expect(found.length, 'Замечания — списком выше').toBe(0);
});
