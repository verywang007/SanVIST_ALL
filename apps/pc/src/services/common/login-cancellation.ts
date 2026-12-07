import { sharedRead, sharedAction } from '@/unified/shared';
export function isAccountCancelling(_account: string, initialStatus: 'active' | 'cancelling') {
 const record=sharedRead<{status:string} | null>('mysany.cancelPrototype.v1',null);
 return record ? record.status==='COOLING' : initialStatus==='cancelling';
}
export function withdrawAccountCancellation(_account: string): void { void _account; sharedAction('cancellation.set',{record:{status:'REVOKED'}}); }

export function accountCoolingEnd(){return sharedRead<{coolingEnd?:string}|null>('mysany.cancelPrototype.v1',null)?.coolingEnd;}
