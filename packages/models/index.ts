export type TenantId = "personal" | "enterprise" | "multi";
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
