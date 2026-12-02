// multi 保留旧存储键，用于“受邀加入其他企业租户”，避免丢失已有场景数据。
export type DemoIdentity = 'equipment-owner' | 'equipment-manager' | 'equipment-operator' | 'sany-agent' | 'equipment-technician' | 'sany-employee';
export type TenantId = "personal" | "enterprise" | "agent" | "multi";
export type DemoRole = "applicant" | "editor" | "reviewer" | "viewer" | "owner";
export type BindingStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "withdrawn"
  | "unbound";
export type CancellationStatus = "NORMAL" | "COOLING" | "REVOKED" | "CANCELLED";
export type TaskStatus = "pending" | "processing" | "completed";
export interface Versioned<T> {
  value: T;
  revision: number;
}
export interface DemoContext {
  tenant: TenantId;
  identity: DemoIdentity;
  role: DemoRole | "auto";
  user: string;
  offset: number;
  fault: "none" | "latency" | "unavailable";
}
export interface Binding {
  id: string;
  device: string;
  status: BindingStatus;
  user: string;
  created: string;
}
export interface Cancellation {
  status: CancellationStatus;
  no: string;
  applyTime: string;
  coolingEnd: string;
  finishTime: string;
  source: "APP" | "MANUAL";
  reason: string;
}
export interface ServiceOrder {
  id: string;
  device: string;
  type: "维修" | "保养" | "我要开机";
  status: TaskStatus;
  created: string;
}
export interface Message {
  id: string;
  title: string;
  created: string;
  readBy: string[];
}
