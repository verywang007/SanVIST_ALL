import type { DivisionMappingState } from '@/services/general-config/division-mapping';

export const divisionMappingSeed: DivisionMappingState = {
  divisions: [
    {
      id: 'demo-earthmoving',
      name: '土方与路面机械事业部',
      sourceDivisions: ['挖掘机械事业部', '路面机械事业部'],
    },
    {
      id: 'demo-lifting',
      name: '起重与高空装备事业部',
      sourceDivisions: ['起重机械事业部', '高空机械事业部'],
    },
    { id: 'demo-concrete', name: '混凝土机械事业部', sourceDivisions: ['泵送事业部'] },
    {
      id: 'demo-mining',
      name: '矿山与桩工装备事业部',
      sourceDivisions: ['矿山装备事业部', '桩工机械事业部'],
    },
  ],
  assignments: {
    PG001: 'demo-earthmoving',
    PG003: 'demo-lifting',
    PG004: 'demo-concrete',
    PG009: 'demo-earthmoving',
    PG011: 'demo-mining',
  },
};
