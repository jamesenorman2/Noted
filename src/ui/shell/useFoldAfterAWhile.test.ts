// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { FOLD_AFTER_MS, folded, leftAlone, markUsed } from './useFoldAfterAWhile';

describe('folding the notebook list after an hour', () => {
  beforeEach(() => localStorage.clear());
  it('counts from the last use, and a first visit is not "left alone"', () => {
    const now = 1_000_000_000_000;
    expect(leftAlone(now)).toBe(false);
    markUsed(now);
    expect(leftAlone(now + FOLD_AFTER_MS - 1)).toBe(false);
    expect(leftAlone(now + FOLD_AFTER_MS)).toBe(true);
  });
  it('folds everything but keeps the open page', () => {
    expect(folded({ open: ['a', 'b'], folder: 'b', page: 'p' })).toEqual({ open: [], page: 'p' });
  });
});
