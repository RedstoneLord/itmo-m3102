import { Section } from '../../components/ui/Section';
import { resolveSubjectFolder } from '../../data/m3102';
import { useGroupStore } from '../group/groupStore';
import { LinkRows } from '../group/LinksPage';
import { FolderRows, listFolder } from '../group/RepoFilePage';

/** Папка репозитория → как она называется у предмета */
const ROOTS: [folder: string, title: string][] = [
  ['Материалы', 'Учебники и файлы'],
  ['Лабораторные', 'Лабораторные'],
  ['Записи лекций', 'Записи лекций'],
];

/** Остальное по предмету из соседних вкладок «Материалов»: готовиться удобнее, когда всё на одном экране */
export function SubjectExtras({ subjectId }: { subjectId: string }) {
  const files = useGroupStore((state) => state.files);
  const links = useGroupStore((state) => state.links).filter((link) => resolveSubjectFolder(link.subject) === subjectId);
  return (
    <>
      {ROOTS.map(([root, title]) => {
        const folder = listFolder(files, root).folders.find((name) => resolveSubjectFolder(name) === subjectId);
        return (
          folder && (
            <Section key={root} title={title}>
              <FolderRows files={files} folder={`${root}/${folder}`} />
            </Section>
          )
        );
      })}
      {links.length > 0 && (
        <Section title="Ссылки">
          <LinkRows links={links} />
        </Section>
      )}
    </>
  );
}
