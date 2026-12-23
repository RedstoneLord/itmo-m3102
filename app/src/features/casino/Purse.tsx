import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { pluralize } from '../../lib/pluralize';
import { ensureSprite, sym } from '../../../../js/slots-art.js';
import styles from './Purse.module.css';

interface PurseProps {
  berries: number;
  /** Бесплатные спины; ноль не показывается */
  free: number;
}

ensureSprite();

/** Кошелёк в шапке зала и коллекции: ягоды крупно, бесплатные спины — рядом */
export function Purse({ berries, free }: PurseProps) {
  return (
    <p className={styles.purse}>
      <i dangerouslySetInnerHTML={{ __html: sym('berry', 34) }} aria-hidden />
      <b>
        <AnimatedNumber value={berries} />
      </b>
      <span>
        {pluralize(berries, ['ягода', 'ягоды', 'ягод']).replace(/^\S+\s/, '')}
        {free > 0 && <small>и {pluralize(free, ['бесплатный спин', 'бесплатных спина', 'бесплатных спинов'])}</small>}
      </span>
    </p>
  );
}
