import { Section } from '../../components/ui/Section';
import { ScenePreview } from '../settings/ScenePreview';
import { SceneryPicker } from '../settings/SceneryPicker';
import { AppearanceDemo } from './AppearanceDemo';
import { BrandDemo } from './BrandDemo';
import styles from './DesignSystemPage.module.css';

/** Лицо сайта: живой вид, знак, ёжик и цвета */
export function LookDemo() {
  return (
    <>
      <Section title="Виды главной" bare>
        <div className={styles.scenes}>
          <ScenePreview />
          <SceneryPicker />
        </div>
      </Section>
      <BrandDemo />
      <AppearanceDemo />
    </>
  );
}
