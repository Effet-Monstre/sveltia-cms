import { expect, test } from '../../fixtures/test.js';
import { getEntryList, openCollection } from '../../fixtures/ui.js';

/**
 * The fork’s `view_filters_by_field` collection option shows one filter menu per field, labelled
 * like the field’s table column, in place of the single Filter menu. One filter per field can be
 * applied at a time, and the filters of different fields all have to match.
 * @see ../../../docs/fork.md
 */

/**
 * @import { Page } from '@playwright/test';
 */

const FIELDS = [
  { name: 'title', label: 'Title' },
  { name: 'status', label: 'Status', widget: 'select', options: ['draft', 'published'] },
  { name: 'category', label: 'Category', widget: 'select', options: ['news', 'events'] },
];

const VIEW_FILTERS = [
  { label: 'Drafts', field: 'status', eq: 'draft' },
  { label: 'Published', field: 'status', eq: 'published' },
  { label: 'News', field: 'category', eq: 'news' },
  { label: 'Events', field: 'category', eq: 'events' },
];

/**
 * The same articles listed twice: with the option, and without it as upstream shows them.
 */
const CONFIG = {
  backend: { name: 'test-repo' },
  media_folder: 'static/images',
  collections: [
    {
      name: 'articles',
      label: 'Articles',
      folder: 'content/articles',
      create: true,
      table_columns: ['title', { field: 'status', label: 'State' }, 'category'],
      view_filters: VIEW_FILTERS,
      view_filters_by_field: true,
      fields: FIELDS,
    },
    {
      name: 'archive',
      label: 'Archive',
      folder: 'content/articles',
      create: true,
      view_filters: VIEW_FILTERS,
      fields: FIELDS,
    },
  ],
};

const FILES = {
  'content/articles/alpha.md': '---\ntitle: Alpha\nstatus: draft\ncategory: news\n---\n',
  'content/articles/bravo.md': '---\ntitle: Bravo\nstatus: published\ncategory: news\n---\n',
  'content/articles/charlie.md': '---\ntitle: Charlie\nstatus: published\ncategory: events\n---\n',
};

test.use({ config: CONFIG });

test.beforeEach(async ({ cms }) => {
  await cms.open();
  await cms.seed(FILES);
  await cms.signIn();
});

/**
 * Get the entry rows, leaving out the header row.
 * @param {Page} page Page.
 * @returns {import('@playwright/test').Locator} Rows.
 */
const getRows = (page) =>
  getEntryList(page)
    .getByRole('row')
    .filter({ has: page.getByRole('gridcell') });

/**
 * Pick an option in a field’s filter menu.
 * @param {any} cms `cms` fixture.
 * @param {Page} page Page.
 * @param {string} menu Menu button label.
 * @param {string} option Option label.
 */
const pick = async (cms, page, menu, option) => {
  await cms.chooseMenuItem(
    page.getByRole('button', { name: menu, exact: true }),
    page.getByRole('menuitemradio', { name: option, exact: true }),
  );
};

test('shows one filter menu per field and combines them', async ({ cms, page }) => {
  await openCollection(page, 'Articles');

  const rows = getRows(page);

  await expect(rows).toHaveText([/Alpha/, /Bravo/, /Charlie/]);
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toHaveCount(0);

  // Labelled like the table column, or else like the field
  await pick(cms, page, 'State', 'Published');
  await expect(rows).toHaveText([/Bravo/, /Charlie/]);

  await pick(cms, page, 'Category', 'News');
  await expect(rows).toHaveText([/Bravo/]);

  // Another option of the same field replaces the field’s filter
  await pick(cms, page, 'State', 'Drafts');
  await expect(rows).toHaveText([/Alpha/]);

  await pick(cms, page, 'Category', 'None');
  await expect(rows).toHaveText([/Alpha/]);

  await pick(cms, page, 'State', 'None');
  await expect(rows).toHaveText([/Alpha/, /Bravo/, /Charlie/]);
});

test('keeps the filters applied when the collection is opened again', async ({ cms, page }) => {
  await openCollection(page, 'Articles');
  await pick(cms, page, 'Category', 'Events');
  await expect(getRows(page)).toHaveText([/Charlie/]);

  // The filters are saved with the collection’s view, which the other collection doesn’t share
  await openCollection(page, 'Archive');
  await expect(getRows(page)).toHaveText([/Alpha/, /Bravo/, /Charlie/]);

  await openCollection(page, 'Articles');
  await expect(getRows(page)).toHaveText([/Charlie/]);
});

test('keeps the single Filter menu without the option', async ({ page }) => {
  await openCollection(page, 'Archive');
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Category', exact: true })).toHaveCount(0);
});
