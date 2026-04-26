export type FeatureFlags<T extends string> = Record<T, boolean>;

export function isModuleEnabled<T extends string>(
  flags: FeatureFlags<T>,
  key: T,
): boolean {
  return Boolean(flags[key]);
}
