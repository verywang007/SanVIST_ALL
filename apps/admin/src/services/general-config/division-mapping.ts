import productGroups from '@/mock/general-config/d365-product-groups.json';
import { divisionMappingSeed } from '@/mock/general-config/division-mapping';
import { sharedRead, sharedWrite } from '@/unified/shared';

export interface DivisionMapping {
  id: string;
  name: string;
  sourceDivisions: string[];
}

export interface DivisionMappingState {
  divisions: DivisionMapping[];
  assignments: Record<string, string>;
}

const key = 'admin.general-config.division-mapping';
export { productGroups };
export const sourceDivisions = [...new Set(productGroups.map((group) => group.division))];

export function getDivisionMappings(): DivisionMappingState {
  type LegacyMapping = Omit<DivisionMapping, 'sourceDivisions'> & { sourceDivision: string };
  const state = sharedRead<{
    divisions: (DivisionMapping | LegacyMapping)[];
    assignments: Record<string, string>;
  }>(key, divisionMappingSeed);
  return {
    ...state,
    divisions: state.divisions.map((row) => {
      if ('sourceDivisions' in row) return row;
      const { sourceDivision, ...division } = row;
      return { ...division, sourceDivisions: [sourceDivision] };
    }),
  };
}

export function saveDivisionMappings(state: DivisionMappingState): void {
  sharedWrite(key, state);
}
