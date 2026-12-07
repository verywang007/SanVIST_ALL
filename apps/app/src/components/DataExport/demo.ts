import {createContext} from 'react';
export type PackingDemoState = 'INITIAL' | 'PACKING' | 'READY' | 'FAILED';
export const PackingDemoContext = createContext<{state:PackingDemoState;completedAt:string|null;setState:(state:PackingDemoState)=>void}|null>(null);
