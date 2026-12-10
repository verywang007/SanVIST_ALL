/** 本地原型统一演示凭据。 */
export const DEMO_ACCOUNT = Object.freeze({userId:'demo-user',account:'13341312180',password:'111',code:'111111'});
export function validCredentials({mode,account,password,code}) {
 return account===DEMO_ACCOUNT.account && (mode==='password'?password===DEMO_ACCOUNT.password:mode==='otp'&&code===DEMO_ACCOUNT.code);
}
