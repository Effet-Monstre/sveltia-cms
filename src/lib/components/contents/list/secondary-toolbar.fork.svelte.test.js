import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { getCollection, selectedCollection } from '$lib/services/contents/collection';
import { setBulkEditMode, setReorderMode } from '$lib/services/contents/collection/view';
import { env } from '$lib/services/user/env.svelte';
import { createMockEntry, initTestConfig, setEntries } from '$lib/test/config';

import SecondaryToolbar from './secondary-toolbar.svelte';

/**
 * Effet Monstre fork: the `view_filters_by_field` option shows one filter menu per field in place
 * of the single Filter menu. Kept apart from the upstream tests of the toolbar so that an upstream
 * sync doesn’t conflict with it. See `docs/fork.md`.
 */

const VIEW_FILTERS = [
  { label: 'Drafts', field: 'draft', pattern: true },
  { label: 'News', field: 'category', eq: 'news' },
];

const FIELDS = [
  { name: 'title', widget: 'string' },
  { name: 'draft', label: 'Draft', widget: 'boolean' },
  { name: 'category', label: 'Category', widget: 'string' },
];

describe('SecondaryToolbar (fork: filter menus by field)', () => {
  beforeAll(async () => {
    await initTestConfig({
      collections: [
        {
          name: 'split',
          folder: 'content/split',
          fields: FIELDS,
          view_filters: VIEW_FILTERS,
          view_filters_by_field: true,
        },
        {
          name: 'single',
          folder: 'content/single',
          fields: FIELDS,
          view_filters: VIEW_FILTERS,
        },
        {
          name: 'none',
          folder: 'content/none',
          fields: FIELDS,
          view_filters_by_field: true,
        },
      ],
    });
  });

  beforeEach(() => {
    env.isSmallScreen = false;
    env.isMediumScreen = false;
    env.isLargeScreen = true;
    setReorderMode(false);
    setBulkEditMode(false);
    setEntries(
      ['split', 'single', 'none'].flatMap((name) => [
        createMockEntry({
          slug: 'a',
          folder: `content/${name}`,
          content: { _default: { title: 'A' } },
        }),
        createMockEntry({
          slug: 'b',
          folder: `content/${name}`,
          content: { _default: { title: 'B' } },
        }),
      ]),
    );
  });

  test('shows one filter menu per field with the option enabled', async () => {
    selectedCollection.current = getCollection('split');
    await render(SecondaryToolbar, {});

    const toolbar = page.getByRole('toolbar', { name: 'Entry List' });

    await expect.element(toolbar.getByRole('button', { name: 'Draft' })).toBeEnabled();
    await expect.element(toolbar.getByRole('button', { name: 'Category' })).toBeEnabled();
    expect(toolbar.getByRole('button', { name: 'Filter', exact: true }).elements()).toHaveLength(0);
  });

  test('keeps the single Filter menu without the option', async () => {
    selectedCollection.current = getCollection('single');
    await render(SecondaryToolbar, {});

    const toolbar = page.getByRole('toolbar', { name: 'Entry List' });

    await expect.element(toolbar.getByRole('button', { name: 'Filter' })).toBeVisible();
    expect(toolbar.getByRole('button', { name: 'Category' }).elements()).toHaveLength(0);
  });

  test('shows no filter menu without filters', async () => {
    selectedCollection.current = getCollection('none');
    await render(SecondaryToolbar, {});

    const toolbar = page.getByRole('toolbar', { name: 'Entry List' });

    await expect.element(toolbar.getByRole('button', { name: 'Sort' })).toBeVisible();
    expect(toolbar.getByRole('button', { name: 'Filter' }).elements()).toHaveLength(0);
    expect(toolbar.getByRole('button', { name: 'Draft' }).elements()).toHaveLength(0);
  });
});
