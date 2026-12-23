import { Palette } from 'lucide-react';
import { Link } from 'react-router';
import { MORE_GROUPS, SECTIONS, type Section as SiteSection } from '../../app/navigation';
import { LiveIcon } from '../../components/ice/LiveIcon';
import { AppearanceMenu } from '../../components/layout/AppearanceMenu';
import { rowClass } from '../../components/ui/List';
import { PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { cn } from '../../lib/cn';
import { useChangelogUnseen } from '../changelog/changelogStore';
import styles from './MorePage.module.css';

/** Страница «Ещё» для телефона: разделы, не поместившиеся в нижнюю панель, настройки и оформление. */
export function MorePage() {
  const changelogUnseen = useChangelogUnseen();
  return (
    <>
      <PageHeader title="Ещё" />
      <div className={styles.groups}>
        {MORE_GROUPS.map(({ title, sections }) => (
          <Section key={title} title={title}>
            <ul className="ice-list">
              {sections.map((section) => (
                <SectionRow key={section.path} section={section} />
              ))}
            </ul>
          </Section>
        ))}
        <Section title="Сайт">
          <ul className="ice-list">
            <SectionRow section={SECTIONS.settings} unseen={changelogUnseen} />
            <li className={cn(rowClass, styles.row, styles.look)}>
              <span className={styles.lookName}>
                <LiveIcon icon={Palette} size={20} className={styles.icon} />
                Оформление
              </span>
              <AppearanceMenu />
            </li>
          </ul>
        </Section>
      </div>
    </>
  );
}

function SectionRow({ section, unseen = false }: { section: SiteSection; unseen?: boolean }) {
  return (
    <li className={cn(rowClass, styles.row)}>
      <Link to={section.path} className="ice-open">
        <LiveIcon icon={section.icon} size={20} className={styles.icon} />
        <span>{section.label}</span>
      </Link>
      {unseen && <span className={styles.dot} role="img" aria-label="есть новое" />}
    </li>
  );
}
