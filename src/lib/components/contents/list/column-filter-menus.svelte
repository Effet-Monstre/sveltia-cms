<!--
  @component
  Effet Monstre fork: one filter menu per field, shown in place of the single Filter menu when the
  collection has the `view_filters_by_field` option. Each menu offers a None item and the filter
  options of its field, one of which can be applied at a time. See `docs/fork.md`.
-->
<script>
  import { _ } from '@sveltia/i18n';
  import { Menu, MenuButton, MenuItemRadio } from '@sveltia/ui';

  import { getConditionKey, getViewConditions } from '$lib/services/common/view';
  import {
    applyColumnFilter,
    getAppliedColumnFilterKey,
    getColumnFilterGroups,
  } from '$lib/services/contents/collection/view/column-filters';

  /**
   * @import {
   * EntryListView,
   * FilteringConditions,
   * InternalEntryCollection,
   * } from '$lib/types/private';
   * @import { FieldKeyPath, ViewFilter } from '$lib/types/public';
   */

  /**
   * @typedef {object} Props
   * @property {InternalEntryCollection} collection Selected entry collection.
   * @property {{ current: EntryListView }} currentView Current view details.
   * @property {ViewFilter[]} filters Filter options.
   * @property {string} aria-controls The `aria-controls` attribute for the menus.
   * @property {boolean} [disabled] Whether to disable the buttons.
   */

  /** @type {Props} */
  let {
    collection,
    currentView,
    filters,
    'aria-controls': ariaControls,
    disabled = false,
  } = $props();

  const groups = $derived(getColumnFilterGroups({ collection, filters }));

  /**
   * Apply a filter to a field, or clear the field’s filter.
   * @param {FieldKeyPath} field Field.
   * @param {FilteringConditions} [conditions] Conditions. Omit to clear the filter.
   */
  const select = (field, conditions) => {
    const view = currentView.current;

    currentView.current = {
      ...view,
      filters: applyColumnFilter({ appliedFilters: view.filters, field, conditions }),
    };
  };
</script>

{#each groups as group (group.field)}
  {@const appliedKey = getAppliedColumnFilterKey({
    appliedFilters: currentView.current.filters,
    group,
  })}
  <MenuButton variant="ghost" label={group.label} {disabled} popupPosition="bottom-right">
    {#snippet popup()}
      <Menu ariaLabel={group.label} aria-controls={ariaControls}>
        <MenuItemRadio
          label={_('sort_keys.none')}
          checked={!appliedKey}
          onSelect={() => select(group.field)}
        />
        {#each group.options as option (getConditionKey(getViewConditions(option)))}
          {@const conditions = getViewConditions(option)}
          <MenuItemRadio
            label={option.label}
            checked={appliedKey === getConditionKey(conditions)}
            onSelect={() => select(group.field, conditions)}
          />
        {/each}
      </Menu>
    {/snippet}
  </MenuButton>
{/each}
