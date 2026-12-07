import { operationLogs } from '@/mock/audit/operationLog';

export interface OperationLog {
  id: string;
  time: string;
  operator: string;
  operatorAccount: string;
  menu: string;
  action: string;
  target: string;
  result: '成功' | '失败';
  ip: string;
  summary: string;
  detail: string;
  before: string;
  after: string;
}

export const fetchOperationLogs = (): OperationLog[] => structuredClone(operationLogs);
