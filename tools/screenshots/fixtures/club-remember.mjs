export * from './club-remove.mjs';
import { shots as base } from './club-remove.mjs';
export const shots = [{ ...base[0], name: 'your-clubs-remember', toggle: ['Remember my choice'] }];
