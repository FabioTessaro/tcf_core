export interface SectionProps {
  title: string;
  /** Section (h2) or subsection (h3); deeper structure goes into field sets, panels or tabs. */
  level?: 2 | 3;
  description?: string;
  /** A 1 px line above, for long sections. */
  divider?: boolean;
}
