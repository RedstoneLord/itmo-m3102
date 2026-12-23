import { AArrowDown, AArrowUp, ALargeSmall } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { IconButton } from '../../components/ui/IconButton';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useDismiss } from '../../lib/useDismiss';
import { useFloatingPosition } from '../../lib/useFloatingPosition';
import { holdPlace } from './readingPlace';
import { useReadingStore, type TextLook } from './readingStore';
import styles from './TextLook.module.css';

const SIZES = [0.85, 0.92, 1, 1.1, 1.2, 1.35, 1.5];
const WIDTHS: { value: TextLook['width']; label: string }[] = [
  { value: 'narrow', label: 'Уже' },
  { value: 'normal', label: 'Обычная' },
  { value: 'wide', label: 'Шире' },
];

/** Размер букв и ширина колонки конспекта. Запоминаются в этом браузере и действуют на все конспекты */
export function TextLookButton({ contentRef, className }: { contentRef: RefObject<HTMLElement | null>; className?: string }) {
  const look = useReadingStore((state) => state.text);
  const setText = useReadingStore((state) => state.setText);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const coords = useFloatingPosition(buttonRef, panelRef, open, 'end');
  useDismiss(panelRef, open, setOpen);
  const step = SIZES.indexOf(look.size);

  function change(patch: Partial<TextLook>) {
    const back = contentRef.current ? holdPlace(contentRef.current) : undefined;
    flushSync(() => setText(patch));
    back?.();
  }

  return (
    <>
      <IconButton
        ref={buttonRef}
        className={className}
        icon={ALargeSmall}
        label="Размер текста"
        aria-expanded={open}
        aria-haspopup="dialog"
        // Нажатие на саму кнопку — не «мимо окна»: иначе она закрыла бы его и тут же открыла снова
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => setOpen(!open)}
      />
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Как показывать текст"
            className={`ice-popover ${styles.panel}`}
            style={coords ? { left: coords.left, top: coords.top, bottom: coords.bottom } : { visibility: 'hidden' }}
          >
            <div className={styles.row}>
              <span>Размер текста</span>
              <IconButton icon={AArrowDown} label="Мельче" disabled={step <= 0} onClick={() => change({ size: SIZES[step - 1]! })} />
              <output>{Math.round(look.size * 100)}%</output>
              <IconButton icon={AArrowUp} label="Крупнее" disabled={step === SIZES.length - 1} onClick={() => change({ size: SIZES[step + 1]! })} />
            </div>
            <div className={styles.width}>
              <span>Ширина колонки</span>
              <SegmentedControl label="Ширина колонки" options={WIDTHS} value={look.width} onChange={(width) => change({ width })} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
