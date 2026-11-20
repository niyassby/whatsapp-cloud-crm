'use client';

import { useOrg } from './queries';

/**
 * The organization's time zone, for every date the UI shows. Until it loads (or when there is no
 * workspace) the browser's own zone is used, so a date is never blank.
 */
export function useTimezone(): string {
  const org = useOrg();
  return org.data?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';
}
