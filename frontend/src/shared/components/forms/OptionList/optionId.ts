/** The element id of option INDEX in list LIST (for aria-activedescendant). */
export function optionId(list: string, index: number): string {
  return `${list}-option-${index}`;
}
