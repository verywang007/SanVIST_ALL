import { sharedStorage } from '@/unified/shared';
import { profileAt } from '@/mock/privacy-workflows/profiles';
import { workflowSamples } from '@/mock/privacy-workflows';
export interface WorkflowRow {
  id: string;
  values: Record<string, string>;
  records: string[];
}
const key = (path: string) => `workflow:${path}`;
export function readRows(path: string, fields: string[]): WorkflowRow[] {
  try {
    const value = sharedStorage.getItem(key(path));
    if (value) {
      const saved = JSON.parse(value) as WorkflowRow[];
      const samples = workflowSamples(path, fields);
      // 仅替换上一版自动生成的占位值，保留用户录入及操作记录。
      return saved.map((row) => {
        const sample = samples.find((s) => s.id === row.id);
        if (!sample) return row;
        const person = profileAt(Number(sample.id) - 1);
        return {
          ...row,
          values: Object.fromEntries(
            Object.entries(row.values).map(([field, v]) => [
              field,
              v === `${field}${row.id}` ||
              (/手机|电话|联系方式/.test(field) && v === person.phone) ||
              (field === '操作人' &&
                (v === profileAt((Number(sample.id) - 1) % 3).name ||
                  ['周启航', '许安宁', '林子辰'].includes(v))) ||
              ['13800000000', 'demo@example.com', '演示地址', '演示内容'].includes(v)
                ? (sample.values[field] ?? v)
                : v,
            ]),
          ),
        };
      });
    }
  } catch {
    /* 使用演示样本 */
  }
  return workflowSamples(path, fields);
}
export function writeRows(path: string, rows: WorkflowRow[]) {
  sharedStorage.setItem(key(path), JSON.stringify(rows));
}
export function exportRows(name: string, fields: string[], rows: WorkflowRow[]) {
  const quote = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const body = [fields, ...rows.map((r) => fields.map((f) => r.values[f] ?? ''))]
    .map((row) => row.map(quote).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export const getVisiblePeople = () => Array.from({ length: 12 }, (_, i) => profileAt(i).name);
