// Where the fixed things sit on the page. Inches from the top left of a US Letter page.
// The scanner flattens a photograph with these numbers, so they change only together with docs/CONTRACTS.md §4.

export const PAGE = { w: 8.5, h: 11 };

/** The square, quiet zone included. It lies below the second fold and never across one. */
export const CODE = { x: 5.38, y: 7.56, size: 2.52 };

/** The name code, quiet zone included, inside the corner that folds back. */
export const SLIP = { x: 7.1, y: 0.42, size: 0.95 };

/** Four marks of different shape. x and y are the top left of a square of MARK inches. */
export const MARK = 0.2;
export const MARKS = [
  { id: "tl", x: 0.3, y: 0.3 }, // solid square
  { id: "tr", x: 8.0, y: 1.62 }, // square ring, below the name code
  { id: "br", x: 8.0, y: 10.5 }, // solid disc
  { id: "bl", x: 0.3, y: 10.5 }, // solid triangle, pointing up
];

/** A sheet is folded in three like a letter. */
export const FOLDS = [11 / 3, 22 / 3];

/**
 * The dashed line of the name corner runs from the top edge to the right edge at 45 degrees, this far from the corner.
 * It has to clear the lower left of SLIP (2.77 from the corner), so the "tr" mark folds back together with the name.
 */
export const NAME_FOLD = 2.82;

/** The magnet card, portrait, and the square on it. */
export const CARD = { w: 3.5, h: 5 };
export const CARD_CODE = { x: 1.31, y: 2.81, size: 2.03 };
