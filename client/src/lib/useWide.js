import { useMediaQuery } from './useMediaQuery';

// A computer, or a tablet on its side: all four lists fit next to each other,
// and a form opens beside them instead of over them. index.css has the same
// width in its "On a computer" part.
const WIDE = '(min-width: 62.5rem)';

export const useWide = () => useMediaQuery(WIDE);
