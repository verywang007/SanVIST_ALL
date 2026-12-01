import { test } from "node:test";
import assert from "node:assert/strict";
import { transition } from "../../packages/workflow/index.mjs";
import { authorize } from "../../packages/permissions/index.mjs";
test("撤销后不能审核，已通过不能重复审核", () => {
  assert.equal(transition("pending", "approve"), "approved");
  assert.throws(() => transition("withdrawn", "approve"));
  assert.throws(() => transition("approved", "approve"));
});
test("角色权限由服务端规则约束", () => {
  assert.doesNotThrow(() => authorize("reviewer", "approve"));
  assert.throws(() => authorize("applicant", "approve"));
  assert.throws(() => authorize("viewer", "submit"));
});
