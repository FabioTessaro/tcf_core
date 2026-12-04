export interface SkeletonProps {
  /** Content is loading for the first time: show the placeholder. */
  loading: boolean;
  /** After this many ms the placeholder gives way to a message (default 10 s). */
  slowAfter?: number;
  /** Announced when a slow load finishes ("Test results loaded"). */
  doneMessage?: string;
}
