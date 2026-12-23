import type { Scenery } from '../../settings/settingsStore';
import { deep } from './deep';
import { gulf } from './gulf';
import { hills } from './hills';
import { pixel } from './pixel';
import { quay } from './quay';
import { retro } from './retro';
import { roofs } from './roofs';
import { space } from './space';
import type { SceneView } from './view';

export const VIEWS: Record<Scenery, SceneView> = { hills, quay, roofs, gulf, space, deep, retro, pixel };
