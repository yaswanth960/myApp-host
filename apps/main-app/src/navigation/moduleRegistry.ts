import type { AppModule } from '../types';
import { featureFlags, type ModuleFlag } from '../config/featureFlags';
import { isModuleEnabled } from '@myorg/shared-utils';

type ModuleLoader = () => Promise<{ default: AppModule }>;

export type ModuleRegistration = {
  key: string;
  title: string;
  flag: ModuleFlag;
  loader: ModuleLoader;
};

export const allModules: ModuleRegistration[] = [
  {
    key: 'MutualFunds',
    title: 'Mutual Funds',
    flag: 'mutualFunds',
    loader: () => import('@myorg/mutual-funds'),
  },
  {
    key: 'CreditCards',
    title: 'Credit Cards',
    flag: 'creditCards',
    loader: () => import('@myorg/credit-cards'),
  },
];

export const enabledModules = allModules.filter(mod =>
  isModuleEnabled(featureFlags, mod.flag),
);
