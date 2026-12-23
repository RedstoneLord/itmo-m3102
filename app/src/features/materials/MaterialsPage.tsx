import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/ui/PageHeader';
import { Swap, useDirection } from '../../components/ui/Swap';
import { Tabs, type TabItem } from '../../components/ui/Tabs';
import { useSyncStamp } from '../../services/syncStore';
import { LinksPage } from '../group/LinksPage';
import { GroupFiles } from '../group/RepoFilePage';
import { useSubjectsStore } from '../subjects/subjectsStore';
import { BookmarksTab } from './BookmarksTab';
import { NotesShelf, SubjectNotes } from './LectureNotesTab';
import styles from './MaterialsPage.module.css';

type MaterialsSection = 'notes' | 'files' | 'links' | 'bookmarks';

const SECTION_TABS: TabItem<MaterialsSection>[] = [
  { value: 'notes', label: 'Конспекты' },
  { value: 'files', label: 'Файлы' },
  { value: 'links', label: 'Ссылки' },
  { value: 'bookmarks', label: 'Закладки' },
];
/** Раньше у учебников, лабораторных и записей были свои вкладки по одному-два файла: старые адреса ведут в общую */
const OLD_TABS = new Set(['materials', 'labs', 'recordings']);

/** Материалы: конспекты группы, файлы (учебники, лабораторные, записи лекций), ссылки и закладки. */
export function MaterialsPage() {
  // Раздел — в адресе (?tab=…), открытый предмет — тоже (?s=matan): «Назад» возвращает на шаг, а не в начало
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'notes';
  const section = OLD_TABS.has(tab) ? 'files' : (SECTION_TABS.find((item) => item.value === tab)?.value ?? 'notes');
  const setSection = (value: MaterialsSection) => setParams(value === 'notes' ? {} : { tab: value });
  const direction = useDirection(SECTION_TABS.findIndex((item) => item.value === section));
  const stamp = useSyncStamp();
  const subject = useSubjectsStore((state) => (section === 'notes' ? state.subjects.find((item) => item.id === params.get('s')) : undefined));
  const depth = useDirection(subject ? 1 : 0);

  return (
    <Swap id={subject?.id ?? ''} direction={depth}>
      {subject ? (
        // У предмета своя шапка: общая с вкладками отодвигала первую лекцию на полэкрана телефона
        <SubjectNotes subject={subject} />
      ) : (
        <>
          <PageHeader title="Материалы" subtitle={stamp ?? undefined} />
          <Tabs label="Раздел материалов" items={SECTION_TABS} value={section} onChange={setSection} className={styles.sectionTabs} />
          <div role="tabpanel">
            <Swap id={section} direction={direction}>
              {section === 'notes' && <NotesShelf />}
              {section === 'links' && <LinksPage embedded />}
              {section === 'files' && <GroupFiles />}
              {section === 'bookmarks' && <BookmarksTab />}
            </Swap>
          </div>
        </>
      )}
    </Swap>
  );
}
