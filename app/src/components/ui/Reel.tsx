import type { CSSProperties } from 'react';
import styles from './Reel.module.css';

const isDigit = (char: string) => char >= '0' && char <= '9';
/** Пять цифр перед нужной — столько «прокручивается», прежде чем барабан встанет */
const before = (digit: string) => [5, 4, 3, 2, 1].map((back) => (Number(digit) + 10 - back) % 10).join('\n');

/** Время или число, цифры которого докручиваются барабаном — при появлении и когда меняются. Скринридер читает обычный текст */
export function Reel({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className={styles.reel} aria-hidden>
        {[...text].map((char, at) => (
          <span key={`${at}${char}`} className={isDigit(char) ? styles.digit : styles.char} style={{ '--at': at } as CSSProperties}>
            {isDigit(char) ? <span data-before={before(char)}>{char}</span> : char}
          </span>
        ))}
      </span>
    </>
  );
}
