export const featureFlags = {
  mutualFunds: true,
  creditCards: true,
} as const;

export type ModuleFlag = keyof typeof featureFlags;
