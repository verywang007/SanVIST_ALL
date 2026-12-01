import { initializeShared } from './unified/shared';
void initializeShared().then(() => import('./render'));
