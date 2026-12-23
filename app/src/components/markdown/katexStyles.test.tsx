import katex from 'katex';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { expect, test } from 'vitest';

const classes = (html: string) => [...new Set([...html.matchAll(/class="([^"]*)"/g)].map((match) => match[1]))].sort();

/**
 * Разметку формул собирает KaTeX внутри rehype-katex, а стили берутся из нашего. В 0.18 классы переименованы:
 * с чужими стилями степени и индексы были в полный рост, а «≠» распадался на «/» и «=».
 */
test('разметка формул — от той же версии KaTeX, что и стили', () => {
  const formula = 'x_0^2 \\neq \\sqrt{\\frac{1}{2}}';
  const html = renderToStaticMarkup(
    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
      {'$' + formula + '$'}
    </ReactMarkdown>,
  );
  expect(classes(html)).toEqual(classes(katex.renderToString(formula)));
});
