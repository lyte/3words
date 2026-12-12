/** Tablets: a touch screen whose shorter side is at least 600px. Phones and desktops stay off. */
export function shouldStartInGroupMode({ coarsePointer, shortSide }) {
  return Boolean(coarsePointer) && Number(shortSide) >= 600;
}
