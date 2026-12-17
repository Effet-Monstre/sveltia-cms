import { describe, expect, test, vi } from 'vitest';

import {
  applyColumnFilter,
  getAppliedColumnFilterKey,
  getColumnFilterGroups,
  isFilterSplitEnabled,
} from './column-filters';

/**
 * Effet Monstre fork: per-field filter menus. See `docs/fork.md`.
 * @import { InternalEntryCollection } from '$lib/types/private';
 */

vi.mock('$lib/services/contents/collection/view/sort-keys', () => ({
  getSortKeyLabel: vi.fn(({ key }) => `Field ${key}`),
}));

/**
 * Create a minimal entry collection.
 * @param {Record<string, any>} [options] Collection options.
 * @returns {InternalEntryCollection} Collection.
 */
const createCollection = (options = {}) =>
  /** @type {InternalEntryCollection} */ ({ name: 'posts', _type: 'entry', ...options });

describe('isFilterSplitEnabled()', () => {
  test('is only enabled by `view_filters_by_field: true`', () => {
    expect(isFilterSplitEnabled(createCollection({ view_filters_by_field: true }))).toBe(true);
    expect(isFilterSplitEnabled(createCollection({ view_filters_by_field: false }))).toBe(false);
    expect(isFilterSplitEnabled(createCollection({ view_filters_by_field: 'yes' }))).toBe(false);
    expect(isFilterSplitEnabled(createCollection())).toBe(false);
    expect(isFilterSplitEnabled(undefined)).toBe(false);
  });
});

describe('getColumnFilterGroups()', () => {
  const drafts = { label: 'Drafts', field: 'draft', pattern: true };
  const news = { label: 'News', field: 'category', eq: 'news' };
  const published = { label: 'Published', field: 'draft', pattern: false };
  const events = { label: 'Events', field: 'category', eq: 'events' };

  test('groups the options by field, in the order each field first appears', () => {
    const groups = getColumnFilterGroups({
      collection: createCollection(),
      filters: [drafts, news, published, events],
    });

    expect(groups).toEqual([
      { field: 'draft', label: 'Field draft', options: [drafts, published] },
      { field: 'category', label: 'Field category', options: [news, events] },
    ]);
  });

  test('prefers the label of the field’s table column', () => {
    const groups = getColumnFilterGroups({
      collection: createCollection({
        table_columns: [{ field: 'draft', label: 'Status' }, 'category'],
      }),
      filters: [drafts, news],
    });

    expect(groups.map(({ label }) => label)).toEqual(['Status', 'Field category']);
  });

  test('takes the label of the first column of a field listed twice, as the table shows', () => {
    const groups = getColumnFilterGroups({
      collection: createCollection({
        table_columns: [
          { field: 'draft', label: 'Status' },
          'draft',
          { field: 'draft', label: 'X' },
        ],
      }),
      filters: [drafts],
    });

    expect(groups.map(({ label }) => label)).toEqual(['Status']);
  });

  test('leaves out an option without a field', () => {
    const groups = getColumnFilterGroups({
      collection: createCollection({ summary_fields: ['summary', 'draft'] }),
      filters: [
        drafts,
        /** @type {any} */ ({ label: 'Broken', pattern: 'x' }),
        /** @type {any} */ ({ label: 'Empty', field: '', pattern: 'x' }),
      ],
    });

    expect(groups).toEqual([{ field: 'draft', label: 'Field draft', options: [drafts] }]);
  });

  test('returns nothing without options', () => {
    expect(getColumnFilterGroups({ collection: createCollection(), filters: [] })).toEqual([]);
  });
});

describe('getAppliedColumnFilterKey()', () => {
  const group = {
    field: 'draft',
    label: 'Draft',
    options: [
      { label: 'Drafts', field: 'draft', pattern: true },
      { label: 'Published', field: 'draft', pattern: false },
    ],
  };

  test('returns the key of the applied option of the group', () => {
    expect(
      getAppliedColumnFilterKey({
        appliedFilters: [
          { field: 'category', eq: 'news' },
          { field: 'draft', pattern: false },
        ],
        group,
      }),
    ).toBe('["draft","false"]');
  });

  test('ignores a filter on the field that is no longer configured', () => {
    expect(
      getAppliedColumnFilterKey({ appliedFilters: [{ field: 'draft', pattern: 'x' }], group }),
    ).toBeUndefined();
  });

  test('returns `undefined` without applied filters', () => {
    expect(getAppliedColumnFilterKey({ appliedFilters: [], group })).toBeUndefined();
    expect(getAppliedColumnFilterKey({ appliedFilters: undefined, group })).toBeUndefined();
  });
});

describe('applyColumnFilter()', () => {
  test('replaces the filters on the field and keeps the others', () => {
    expect(
      applyColumnFilter({
        appliedFilters: [
          { field: 'draft', pattern: true },
          { field: 'category', eq: 'news' },
          { field: 'draft', pattern: 'x' },
        ],
        field: 'draft',
        conditions: { field: 'draft', pattern: false },
      }),
    ).toEqual([
      { field: 'category', eq: 'news' },
      { field: 'draft', pattern: false },
    ]);
  });

  test('clears the filter on the field without conditions', () => {
    expect(
      applyColumnFilter({
        appliedFilters: [
          { field: 'draft', pattern: true },
          { field: 'category', eq: 'news' },
        ],
        field: 'draft',
      }),
    ).toEqual([{ field: 'category', eq: 'news' }]);
  });

  test('starts a list when the view has none', () => {
    expect(
      applyColumnFilter({
        appliedFilters: undefined,
        field: 'draft',
        conditions: { field: 'draft', pattern: true },
      }),
    ).toEqual([{ field: 'draft', pattern: true }]);
  });
});
