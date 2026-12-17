import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { createRawState } from '$lib/services/utils/state.svelte';

import ColumnFilterMenus from './column-filter-menus.svelte';

/**
 * Effet Monstre fork: per-field filter menus. See `docs/fork.md`.
 */

const collection = /** @type {any} */ ({
  name: 'posts',
  _type: 'entry',
  fields: [
    { name: 'draft', label: 'Draft', widget: 'boolean' },
    { name: 'category', label: 'Category', widget: 'string' },
  ],
  table_columns: [{ field: 'draft', label: 'Status' }, 'category'],
});

const filters = [
  { label: 'Drafts', field: 'draft', pattern: true },
  { label: 'News', field: 'category', eq: 'news' },
  { label: 'Published', field: 'draft', pattern: false },
  { label: 'Events', field: 'category', eq: 'events' },
];

/**
 * Whether a menu popup is open.
 * @returns {boolean} Result.
 */
const isMenuOpen = () => !!document.querySelector('dialog.popup.open');

/**
 * Open a menu and wait for it.
 * @param {string} name Button name.
 */
const openMenu = async (name) => {
  await expect.poll(isMenuOpen).toBe(false);
  await page.getByRole('button', { name }).click();
  await expect.poll(isMenuOpen).toBe(true);
};

/**
 * Get the open menu popup. A closed popup can linger in the DOM for a while, so the open one has
 * to be picked explicitly.
 * @returns {import('vitest/browser').Locator} Locator.
 */
const getOpenMenu = () =>
  page.elementLocator(/** @type {HTMLElement} */ (document.querySelector('dialog.popup.open')));

/**
 * Get the text of the radio items of the open menu.
 * @returns {string[]} Texts, with a check mark icon on the checked one.
 */
const getItemTexts = () =>
  getOpenMenu()
    .getByRole('menuitemradio')
    .elements()
    .map((el) => /** @type {string} */ (el.textContent).replace(/\s+/g, ' ').trim());

describe('ColumnFilterMenus', () => {
  // The popup opens right-aligned to the button, so give it room, or it overflows the viewport
  beforeEach(() => {
    document.body.style.paddingInlineStart = '320px';
  });

  afterEach(() => {
    document.body.style.paddingInlineStart = '';
  });

  test('offers one menu per field, labelled like its column', async () => {
    const currentView = createRawState(/** @type {any} */ ({}));

    await render(ColumnFilterMenus, {
      collection,
      currentView,
      filters,
      'aria-controls': 'entry-list',
    });

    await expect.element(page.getByRole('button', { name: 'Status' })).toBeEnabled();
    await expect.element(page.getByRole('button', { name: 'Category' })).toBeEnabled();
    expect(page.getByRole('button').elements()).toHaveLength(2);

    await openMenu('Status');

    const menu = page.getByRole('menu', { name: 'Status' });

    await expect.element(menu).toHaveAttribute('aria-controls', 'entry-list');
    expect(getItemTexts()).toEqual(['None check', 'Drafts', 'Published']);
  });

  test('applies one filter per field and keeps the other fields’ filters', async () => {
    const currentView = createRawState(
      /** @type {any} */ ({ view: 'table', filters: [{ field: 'category', eq: 'news' }] }),
    );

    await render(ColumnFilterMenus, { collection, currentView, filters, 'aria-controls': 'list' });

    await openMenu('Category');
    expect(getItemTexts()).toEqual(['None', 'News check', 'Events']);
    await getOpenMenu().getByRole('menuitemradio', { name: 'Events' }).click();
    await expect
      .poll(() => currentView.current.filters)
      .toEqual([{ field: 'category', eq: 'events' }]);

    await openMenu('Status');
    await getOpenMenu().getByRole('menuitemradio', { name: 'Drafts' }).click();
    await expect
      .poll(() => currentView.current.filters)
      .toEqual([
        { field: 'category', eq: 'events' },
        { field: 'draft', pattern: true },
      ]);

    // Picking another option of the same field replaces the field’s filter
    await openMenu('Status');
    await getOpenMenu().getByRole('menuitemradio', { name: 'Published' }).click();
    await expect
      .poll(() => currentView.current.filters)
      .toEqual([
        { field: 'category', eq: 'events' },
        { field: 'draft', pattern: false },
      ]);

    await openMenu('Category');
    await getOpenMenu().getByRole('menuitemradio', { name: 'None' }).click();
    await expect
      .poll(() => currentView.current.filters)
      .toEqual([{ field: 'draft', pattern: false }]);
    // Other view settings are kept
    expect(currentView.current.view).toBe('table');
  });

  test('disables the buttons', async () => {
    const currentView = createRawState(/** @type {any} */ ({}));

    await render(ColumnFilterMenus, {
      collection,
      currentView,
      filters,
      disabled: true,
      'aria-controls': 'list',
    });

    await expect.element(page.getByRole('button', { name: 'Status' })).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Category' })).toBeDisabled();
  });

  test('renders nothing without options', async () => {
    const currentView = createRawState(/** @type {any} */ ({}));

    await render(ColumnFilterMenus, {
      collection,
      currentView,
      filters: [],
      'aria-controls': 'list',
    });

    expect(page.getByRole('button').elements()).toHaveLength(0);
  });
});
