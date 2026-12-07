// Moving the focused cell of a grid table (10.01.3, 10.01.7): arrows,
// Home / End (the row), Ctrl + Home / End (the table), Page Up / Down (10
// rows). Pure, so it is tested on its own.
export interface CellPosition {
  row: number;
  col: number;
}

const PAGE = 10;

/** Where KEY moves the focus from AT in a ROWS × COLS grid; undefined: not a move key. */
export function moveCell(
  at: CellPosition,
  key: string,
  rows: number,
  cols: number,
  ctrl: boolean,
): CellPosition | undefined {
  const clamp = (row: number, col: number) => ({
    row: Math.min(Math.max(0, row), Math.max(0, rows - 1)),
    col: Math.min(Math.max(0, col), Math.max(0, cols - 1)),
  });
  switch (key) {
    case "ArrowUp":
      return clamp(at.row - 1, at.col);
    case "ArrowDown":
      return clamp(at.row + 1, at.col);
    case "ArrowLeft":
      return clamp(at.row, at.col - 1);
    case "ArrowRight":
      return clamp(at.row, at.col + 1);
    case "Home":
      return ctrl ? clamp(0, 0) : clamp(at.row, 0);
    case "End":
      return ctrl ? clamp(rows - 1, cols - 1) : clamp(at.row, cols - 1);
    case "PageUp":
      return clamp(at.row - PAGE, at.col);
    case "PageDown":
      return clamp(at.row + PAGE, at.col);
    default:
      return undefined;
  }
}

/** The cells between two corners, as row and column bounds. */
export function rangeBounds(a: CellPosition, b: CellPosition) {
  return {
    top: Math.min(a.row, b.row),
    bottom: Math.max(a.row, b.row),
    left: Math.min(a.col, b.col),
    right: Math.max(a.col, b.col),
  };
}

export function inRange(cell: CellPosition, a: CellPosition, b: CellPosition): boolean {
  const range = rangeBounds(a, b);
  return (
    cell.row >= range.top &&
    cell.row <= range.bottom &&
    cell.col >= range.left &&
    cell.col <= range.right
  );
}
