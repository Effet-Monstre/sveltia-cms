/**
 * Effet Monstre fork: a collection with the `view_filters_by_field` option gets one filter menu per
 * field in place of the single Filter menu. See `docs/fork.md`. The menus read and write the same
 * `filters` list of the view as the Filter menu does, so nothing else changes: an applied filter is
 * saved with the view and matched by `filterEntries()`, and filters on different fields still all
 * have to match. Only one filter per field can be applied at a time.
 */

import { getConditionKey, getViewConditions } from '$lib/services/common/view';
import { getSortKeyLabel } from '$lib/services/contents/collection/view/sort-keys';
import { getConfiguredTableColumns } from '$lib/services/contents/collection/view/table-keys';

/**
 * @import { FilteringConditions, InternalEntryCollection } from '$lib/types/private';
 * @import { FieldKeyPath, ViewFilter } from '$lib/types/public';
 */

/**
 * Filter options of one field, shown in a menu of their own.
 * @typedef {object} ColumnFilterGroup
 * @property {FieldKeyPath} field Field the options filter by.
 * @property {string} label Menu label: the field’s table column label, or else its field label.
 * @property {ViewFilter[]} options Filter options, in the order they are configured.
 */

/**
 * Check whether a collection shows one filter menu per field.
 * @param {InternalEntryCollection | undefined} collection Entry collection.
 * @returns {boolean} Whether the `view_filters_by_field` option is `true`.
 */
export const isFilterSplitEnabled = (collection) => collection?.view_filters_by_field === true;

/**
 * Group the filter options of a collection by field, in the order each field first appears. An
 * option without a field, which the configuration parser reports, is left out.
 * @param {object} args Arguments.
 * @param {InternalEntryCollection} args.collection Entry collection.
 * @param {ViewFilter[]} args.filters Filter options.
 * @returns {ColumnFilterGroup[]} Groups.
 */
export const getColumnFilterGroups = ({ collection, filters }) => {
  // A key listed twice only gets one column, the first, so its label is the one shown
  const columnLabels = new Map(
    (getConfiguredTableColumns(collection) ?? [])
      .toReversed()
      .map(({ key, label }) => [key, label]),
  );

  const groups = Map.groupBy(
    filters.filter(({ field }) => typeof field === 'string' && !!field),
    ({ field }) => field,
  );

  return [...groups].map(([field, options]) => ({
    field,
    label: columnLabels.get(field) || getSortKeyLabel({ collection, key: field }),
    options,
  }));
};

/**
 * Get the condition key of the filter applied to a group’s field, if any.
 * @param {object} args Arguments.
 * @param {FilteringConditions[] | undefined} args.appliedFilters Filters applied to the view.
 * @param {ColumnFilterGroup} args.group Group.
 * @returns {string | undefined} Key, as given by `getConditionKey()`. `undefined` if no filter of
 * the group is applied, including when the view holds a filter on the field that is no longer
 * configured, which `filterEntries()` ignores.
 */
export const getAppliedColumnFilterKey = ({ appliedFilters, group }) => {
  const optionKeys = group.options.map((option) => getConditionKey(getViewConditions(option)));

  return (appliedFilters ?? []).map(getConditionKey).find((key) => optionKeys.includes(key));
};

/**
 * Apply a filter to a field, replacing any filter already applied to it, or clear the field’s
 * filter. The filters on other fields are kept.
 * @param {object} args Arguments.
 * @param {FilteringConditions[] | undefined} args.appliedFilters Filters applied to the view.
 * @param {FieldKeyPath} args.field Field.
 * @param {FilteringConditions} [args.conditions] Conditions to apply. Omit to clear the filter.
 * @returns {FilteringConditions[]} Updated filters.
 */
export const applyColumnFilter = ({ appliedFilters, field, conditions }) => [
  ...(appliedFilters ?? []).filter((filter) => filter.field !== field),
  ...(conditions ? [conditions] : []),
];
