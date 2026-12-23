import katex from 'katex';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { diagramError } from '../../components/diagrams/DiagramBlock';
import { isDiagramLanguage } from '../../components/diagrams/languages';
import { parseQuiz, quizPageToMarkdown } from '../../components/quiz/parseQuiz';
import { normalizeMath } from '../../lib/mathCompat';
import { convertContainerCallouts } from '../../lib/remarkCallouts';

/**
 * Что в конспекте не откроется на сайте. Только для проверки `npm run notes` (в приложение не попадает), поэтому лежит
 * рядом с читалкой: разбирает текст тем же кодом, что и она.
 */
export interface NoteProblem {
  line: number;
  text: string;
}

interface MdNode {
  type: string;
  value?: string;
  lang?: string | null;
  url?: string;
  children?: MdNode[];
  position?: { start: { line: number } };
}

const LINK_ELSEWHERE = /^(https?:|mailto:|tel:|data:|#)/i;
/** `\vee` и `\alpha`, пропущенные через программу, которая поняла `\v` и `\a` как спецсимволы */
// eslint-disable-next-line no-control-regex
const EATEN = /[\x00-\x08\x0b\x0c\x0e-\x1f]/;

const short = (text: string) => {
  const line = text.trim().replace(/\s+/g, ' ');
  return line.length > 60 ? `${line.slice(0, 60)}…` : line;
};
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error)).replace(/^KaTeX parse error:\s*/, '');

export function noteProblems(path: string, raw: string, fileExists: (path: string) => boolean): NoteProblem[] {
  const problems: NoteProblem[] = [];
  const rawLines = raw.split('\n');
  // Перед разбором текст меняется (выноски, формулы), и номера строк съезжают: ищем место в исходном файле
  const lineOf = (node: MdNode, sample: string) => {
    const first = sample.split('\n').find((line) => line.trim());
    const near = node.position?.start.line ?? 1;
    const found = rawLines.flatMap((line, index) => (first && line.includes(first.trim()) ? [index + 1] : []));
    return found.sort((a, b) => Math.abs(a - near) - Math.abs(b - near))[0] ?? near;
  };

  rawLines.forEach((line, index) => {
    if (EATEN.test(line)) problems.push({ line: index + 1, text: `Невидимый символ вместо начала команды: «${short(line.replace(EATEN, '␣'))}»` });
  });

  const check = (node: MdNode) => {
    const value = node.value ?? '';
    if (node.type === 'inlineMath' || node.type === 'math') {
      try {
        katex.renderToString(value, { throwOnError: true, strict: false, displayMode: node.type === 'math' });
      } catch (error) {
        // Причина уже названа строкой выше
        if (!EATEN.test(value)) problems.push({ line: lineOf(node, value), text: `Формула не читается: «${short(value)}» — ${reason(error)}` });
      }
    }
    if (node.type === 'code' && node.lang && isDiagramLanguage(node.lang)) {
      const error = diagramError(node.lang, value);
      if (error) {
        const mermaid = /^\s*(flowchart|graph (TD|LR|TB|BT|RL)|sequenceDiagram|classDiagram|stateDiagram|erDiagram|mindmap)\b/.test(value);
        problems.push({
          line: lineOf(node, value),
          text: `Схема ${node.lang} не рисуется: ${error}${mermaid ? ' (похоже на mermaid: поменяйте язык блока)' : ''}`,
        });
      }
    }
    if (node.type === 'code' && node.lang === 'quiz') {
      try {
        if (!parseQuiz(value).questions.length) throw new Error('нет ни одного вопроса');
      } catch (error) {
        problems.push({ line: lineOf(node, value), text: `Тест не открывается: ${reason(error)}` });
      }
    }
    if ((node.type === 'link' || node.type === 'image') && node.url && !LINK_ELSEWHERE.test(node.url)) {
      const what = node.type === 'image' ? 'Картинка' : 'Ссылка';
      if (/^[a-z][a-z0-9+.-]*:/i.test(node.url))
        problems.push({ line: lineOf(node, node.url), text: `${what} на чужой компьютер: ${short(node.url)}` });
      else {
        const target = decodeURIComponent(new URL(node.url, `https://notes/${encodeURI(path)}`).pathname).slice(1);
        if (!fileExists(target)) problems.push({ line: lineOf(node, node.url), text: `${what} ведёт на файл, которого нет: ${short(node.url)}` });
      }
    }
    node.children?.forEach(check);
  };

  const text = normalizeMath(convertContainerCallouts(quizPageToMarkdown(raw)));
  renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath, () => (tree: MdNode) => check(tree)] }, text));
  return problems.sort((a, b) => a.line - b.line);
}
