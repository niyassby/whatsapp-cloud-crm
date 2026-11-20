import type { TagDto } from '@wacrm/shared';

/** Tags stay neutral: a colored dot carries the tag's own color, so they never read as statuses. */
export function TagChip({ tag }: { tag: TagDto }) {
  return (
    <span
      data-user-text
      dir="auto"
      className="inline-flex items-center gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-xs"
    >
      <span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} aria-hidden />
      {tag.name}
    </span>
  );
}
