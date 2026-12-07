import {sharedContext,sharedRead} from '@/unified/shared';
/** 使用当前共享账号的绑定手机号，不将演示登录账号视为所有用户的手机号。 */
export function currentAccountPhone():string {
  const users=sharedRead<{users:{id:string;phone?:string}[]}>('ms_user_management_demo',{users:[]}).users;
  const phone=users.find(user=>user.id===(sharedContext().user||'demo-user'))?.phone||'';
  return phone.replace(/^\+86\s*/, '').replace(/\s|-/g,'');
}
export function matchesAccountPhone(phone:string):boolean {
  return /^1\d{10}$/.test(phone)&&phone===currentAccountPhone();
}
