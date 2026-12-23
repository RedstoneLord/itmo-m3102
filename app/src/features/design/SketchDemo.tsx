import { DaysAhead, type DayMark } from '../../components/ui/DaysAhead';
import { LiveScene } from '../subjects/SubjectScene';
import { Demo } from './Demo';
import styles from './DesignSystemPage.module.css';

const MARKS: DayMark[] = [
  { id: 'a', date: '2026-10-02', label: 'ИСРПО', title: 'ИСРПО — Плагин', hot: true },
  { id: 'b', date: '2026-10-05', label: 'Решить листок по линейной алгебре', title: 'Решить листок по линейной алгебре' },
  { id: 'c', date: '2026-10-09', label: 'АИСД', title: 'АИСД — Лаба 2' },
  { id: 'd', date: '2026-10-09', label: 'ОП', title: 'ОП — Вторая лаба' },
];

/** Рисунки предметов и полоса дней */
export default function SketchDemo() {
  return (
    <>
      <Demo label="Чертежи предметов · Sketch: рисунок пером, оживает под курсором; на «Предметах», в шапке предмета, на колодах и билетах">
        <div className={styles.sketches}>
          {['linal', 'matan', 'dm', 'aisd', 'op', 'isrpo'].map((id) => (
            <LiveScene key={id} subjectId={id} name={id} />
          ))}
        </div>
      </Demo>
      <Demo label="Полоса дней · DaysAhead: «Учебный план» и «Дедлайны»; длинное название занимает свободные дни рядом">
        <div className={styles.blocks}>
          <DaysAhead today="2026-10-01" marks={MARKS} onPick={() => undefined} />
        </div>
      </Demo>
    </>
  );
}
