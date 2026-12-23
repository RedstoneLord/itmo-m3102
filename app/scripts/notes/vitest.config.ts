import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { groupFiles } from '../groupFiles.ts';

/** `npm run notes` — проверка конспектов группы. Отдельно от тестов: ошибка в лекции не должна выглядеть поломкой сайта */
export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  plugins: [groupFiles()],
  test: { include: ['scripts/notes/*.check.ts'], environment: 'jsdom', setupFiles: ['src/test/setup.ts'], testTimeout: 120_000 },
});
