export function authorize(role, action) {
 const allowed={applicant:['submit','withdraw'],reviewer:['approve','reject'],viewer:[]};
 if(!allowed[role]?.includes(action))throw Object.assign(new Error('当前演示角色无此操作权限'),{status:403});
}
