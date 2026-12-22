import { resolveSubjectFolder, SUBJECT_SHORT_NAMES } from '../../data/m3102';
import type { ISODate } from '../../types/models';
import { useGroupStore, type GroupDeadline } from '../group/groupStore';
import { useHomeworkStore, type HomeworkItem } from '../homework/homeworkStore';
import { plainHeading } from '../materials/noteTopics';
import { deadlineSubjectId } from '../subjects/subjectStats';

/** Что сдать: дедлайн группы или домашка — для «Дня» и «Дневника» это один список */
export interface DueItem {
  id: string;
  kind: 'deadline' | 'homework';
  /** Пусто — без срока */
  date: ISODate | '';
  subjectId?: string;
  /** Короткое имя предмета; у общих дедлайнов его нет */
  subject: string;
  text: string;
  done: boolean;
}

/** Задание одной строкой: без ссылок, списков и прочей разметки markdown */
export const taskLine = (markdown: string) =>
  plainHeading(
    markdown
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .split('\n')
      .map((line) => line.replace(/^\s*(#+|[-*+]|\d+\.|>)\s+/, '').trim())
      .filter(Boolean)
      .join(', '),
  ).replace(/([:;,.]),/g, '$1');

interface DueSource {
  deadlines: GroupDeadline[];
  deadlinesDone: Record<string, unknown>;
  homework: HomeworkItem[];
  homeworkDone: Record<string, unknown>;
}

/** По датам, без срока — в конце; в один день сначала дедлайны */
export function dueItems({ deadlines, deadlinesDone, homework, homeworkDone }: DueSource): DueItem[] {
  const items: DueItem[] = [
    ...deadlines.map((item): DueItem => {
      const subjectId = deadlineSubjectId(item.name);
      return {
        id: item.id,
        kind: 'deadline',
        date: item.deadline.slice(0, 10),
        subjectId,
        subject: SUBJECT_SHORT_NAMES[subjectId ?? ''] ?? '',
        // «ИСРПО - Плагин»: предмет показан отдельно
        text: subjectId ? item.name.replace(/^[^-–—]+[-–—]\s*/, '') : item.name,
        done: Boolean(deadlinesDone[item.id]),
      };
    }),
    ...homework.map((item): DueItem => {
      const subjectId = resolveSubjectFolder(item.subject);
      return {
        id: item.id,
        kind: 'homework',
        date: item.due,
        subjectId,
        subject: SUBJECT_SHORT_NAMES[subjectId ?? ''] ?? item.subject,
        text: taskLine(item.text),
        done: Boolean(homeworkDone[item.id]),
      };
    }),
  ];
  return items.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.kind.localeCompare(b.kind));
}

export function useDueItems() {
  const deadlines = useGroupStore((state) => state.deadlines);
  const deadlinesDone = useGroupStore((state) => state.deadlinesDone);
  const toggleDeadline = useGroupStore((state) => state.toggleDeadlineDone);
  const homework = useHomeworkStore((state) => state.items);
  const homeworkDone = useHomeworkStore((state) => state.done);
  const toggleHomework = useHomeworkStore((state) => state.toggleDone);
  return {
    items: dueItems({ deadlines, deadlinesDone, homework, homeworkDone }),
    toggle: (item: DueItem, done: boolean) => (item.kind === 'deadline' ? toggleDeadline : toggleHomework)(item.id, done),
  };
}
