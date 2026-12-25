interface SanyBindingRecord {
  id: string;
  type: string;
  tonnage?: number;
  connectivity: string;
  warranty: string;
  customer: string;
}

export const sanyBindingCatalog: SanyBindingRecord[] = [
  { id: 'TH1256CF1348', type: '伸缩臂叉车', connectivity: '-', warranty: '-', customer: '--' },
];
