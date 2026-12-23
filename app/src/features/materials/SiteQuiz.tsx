import { useEffect, useState } from 'react';
import { Quiz } from '../../components/quiz/Quiz';
import { siteQuizFor, siteQuizKey } from './siteQuizzes';
import styles from './SiteQuiz.module.css';

/** «Проверь себя» под конспектом M3102 — тест с этого сайта (см. siteQuizzes.ts), если он есть */
export function SiteQuiz({ sourceRef }: { sourceRef: string | undefined }) {
  const load = siteQuizFor(sourceRef);
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setSource(null);
    void load?.().then((text) => alive && setSource(text));
    return () => {
      alive = false;
    };
  }, [load]);

  if (!source) return null;
  return (
    <section className={styles.section} aria-labelledby="site-quiz">
      <h2 id="site-quiz" className={styles.title}>
        Проверь себя
      </h2>
      <p className={styles.note}>Тест этого сайта: вопросы составлены по конспекту, в репозитории группы их нет.</p>
      <Quiz source={source} quizKey={`site:${siteQuizKey(sourceRef!)}`} />
    </section>
  );
}
