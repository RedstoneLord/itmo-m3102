import styles from './PageSkeleton.module.css';

/**
 * Пока догружается страница — её «скелет»: заголовок и блоки на своих местах, а не пустой фон.
 * Появляется с задержкой 150 мс: быстрая загрузка не успевает мигнуть заглушкой.
 */
export function PageSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Страница загружается">
      <span className={`ice-skeleton ${styles.title}`} />
      <span className={`ice-skeleton ${styles.subtitle}`} />
      <div className={styles.grid}>
        <span className={`ice-skeleton ${styles.block}`} />
        <span className={`ice-skeleton ${styles.block}`} />
        <span className={`ice-skeleton ${styles.wide}`} />
      </div>
    </div>
  );
}
