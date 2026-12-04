/** Maximum widths (02.03): S 720, M 1080, L 1440 (default); full for viewers, canvases, maps. */
export type ContainerSize = "s" | "m" | "l" | "full";

export interface ContainerProps {
  size?: ContainerSize;
  /** No top space (24 under the bar, 16 on phones): when something sits above it in the same region. */
  flushTop?: boolean;
}
