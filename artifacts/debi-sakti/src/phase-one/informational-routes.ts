import { phaseOnePaths } from './PhaseOnePage';
import { mahavidyaPaths } from './mahavidya-content';
import { deviDetailPaths } from './editorial';
import { adyaMaaInformationPath, legacyAdyaMaaInformationPath } from '../launch-menu';

// Shared with the actual renderer and route tests; no second Dash Mahavidya page.
export function resolveInformationalRoute(path: string) {
  const normalized = path.replace(/\/+$/, '') || '/';
  if (normalized === legacyAdyaMaaInformationPath) {
    return { kind: 'devi' as const, path: adyaMaaInformationPath };
  }
  if (mahavidyaPaths.includes(normalized)) return { kind: 'mahavidya' as const, path: normalized };
  if (phaseOnePaths.includes(normalized)) return { kind: 'phase-one' as const, path: normalized };
  if (deviDetailPaths.includes(normalized) || normalized === '/sacred-sites/kalighat') return { kind: 'devi' as const, path: normalized };
  return null;
}
