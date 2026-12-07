export type PujaReviewEditSegment =
  | 'booking-details'
  | 'participation'
  | 'participants'
  | 'delivery'
  | 'sankalp'
  | 'arpan'
  | 'seva';

export type PujaReviewEditorDestination<TPackage extends string> =
  | { kind: 'section'; sectionId: string }
  | { kind: 'dialog'; packageId: TPackage; step: 'details' | 'arpan' | 'seva' };

const sectionBySegment: Partial<Record<PujaReviewEditSegment, string>> = {
  'booking-details': 'selection',
  participation: 'selection',
  delivery: 'delivery-section',
  sankalp: 'sankalp-section',
};

export function resolvePujaReviewEditorDestination<TPackage extends string>(
  segment: PujaReviewEditSegment,
  prefix: string,
  selectedPackageId: TPackage | null,
): PujaReviewEditorDestination<TPackage> {
  if (segment === 'participants' || segment === 'arpan' || segment === 'seva') {
    if (selectedPackageId) {
      return {
        kind: 'dialog',
        packageId: selectedPackageId,
        step: segment === 'participants' ? 'details' : segment,
      };
    }
    return { kind: 'section', sectionId: `${prefix}-selection` };
  }

  return {
    kind: 'section',
    sectionId: `${prefix}-${sectionBySegment[segment] ?? 'selection'}`,
  };
}
