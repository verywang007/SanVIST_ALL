export function transition(status, action) {
 const next = {pending:{approve:'approved',reject:'rejected',withdraw:'withdrawn'}}[status]?.[action];
 if(!next)throw Object.assign(new Error('申请状态已变化，无法执行该操作，请刷新后重试'),{status:409});
 return next;
}
