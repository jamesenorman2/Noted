import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type { Nav } from '../../model/nav';

const USED_KEY = 'jnote.navUsed';
/** Left alone this long, the notebook list goes back to being fully folded. */
export const FOLD_AFTER_MS = 60 * 60_000;

/** Has the app gone unused for an hour? (Never used before counts as no.) */
export function leftAlone(now = Date.now()): boolean {
  const used = Number(localStorage.getItem(USED_KEY));
  return used > 0 && now - used >= FOLD_AFTER_MS;
}
export const markUsed = (now = Date.now()): void => {
  try {
    localStorage.setItem(USED_KEY, String(now));
  } catch {
    /* storage full: the list just folds a little early or late */
  }
};
/** The same place, with every notebook and folder folded. An open page stays open, so nothing being read or written is lost. */
export const folded = (nav: Nav): Nav => ({ open: [], page: nav.page });

/** While the app is open (or comes back to the front), folds the list once it has been left alone for an hour. */
export function useFoldAfterAWhile(setNav: Dispatch<SetStateAction<Nav>>): void {
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'hidden' || !leftAlone()) return; // on the way out there is no time to save it: wait for the return
      markUsed();
      setNav((n) => (n.open.length || n.folder ? folded(n) : n));
    };
    let last = 0;
    const used = () => {
      check(); // before the tap counts as use, or an hour away would be forgotten
      if (Date.now() - last > 5_000) markUsed((last = Date.now()));
    };
    check();
    markUsed();
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pointerdown', used, true);
    window.addEventListener('keydown', used, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pointerdown', used, true);
      window.removeEventListener('keydown', used, true);
    };
  }, [setNav]);
}
