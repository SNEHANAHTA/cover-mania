import { memo, useState } from 'react';
import FilterChip from './FilterChip';
import FilterGroup from './FilterGroup';
import { coverTypes } from '../../utils/mockData';
import { useStoreSettings } from '../../hooks/useStoreOptions';
import { coverTypeList, coverTypeName, coverTypeSlug, coverTypesFor, OFFERS, FILTER_GROUPS } from '../../utils/shopFilters';
import { formatRupees } from '../../utils/format';

const GROUP_ORDER = ['phone', 'type', 'style', 'offers'];

// The filter groups, shared by the desktop sidebar (`collapsible`) and the phone sheet (`only` one group).
// `shop` is the object from useShopFilters.
function FilterPanel({ shop, collapsible = false, only }) {
  const { coverPrices } = useStoreSettings();
  const {
    brand, model, coverType, style, offer, styleCounts, offerCounts, groupValues, update, phones, categories, availableTypes,
  } = shop;
  const [closed, setClosed] = useState({});

  // Tapping the selected option again clears it
  const pick = (key, current, value) => update({ [key]: current === value ? '' : value });

  // Picking a model drops a chosen cover type that model can't be made in
  const pickModel = (name) => {
    const next = model === name ? '' : name;
    const keepType = !coverType || coverTypesFor(phones, brand, next).includes(coverType);
    update(keepType ? { model: next } : { model: next, type: '' });
  };

  const renderGroup = (id) => {
    switch (id) {
      case 'phone':
        return (
          <>
            <div className="d-flex flex-wrap gap-2">
              {phones.brands.map((b) => (
                <FilterChip key={b} active={brand === b} onClick={() => update({ brand: brand === b ? '' : b, model: '' })}>
                  {b}
                </FilterChip>
              ))}
            </div>
            {brand && (
              <>
                <p className="filter-sublabel">{brand} model</p>
                <div className="d-flex flex-wrap gap-2">
                  {(phones.byBrand[brand] || []).map((m) => (
                    <FilterChip
                      key={m.id}
                      active={model === m.name}
                      disabled={m.available === false}
                      title={m.available === false ? 'Temporarily unavailable' : undefined}
                      onClick={() => pickModel(m.name)}
                    >
                      {m.name}
                    </FilterChip>
                  ))}
                </div>
              </>
            )}
            <p className="filter-note text-body-secondary mt-3 mb-0">
              Every design is printed for every phone. Pick yours and it’s pre-selected when you open a design.
            </p>
          </>
        );
      case 'type':
        return (
          <>
            <div className="d-flex flex-wrap gap-2">
              {coverTypes.map((type) => (
                <FilterChip
                  key={type}
                  active={coverType === type}
                  meta={formatRupees(coverPrices[type])}
                  disabled={!availableTypes.includes(type)}
                  onClick={() => pick('type', coverType && coverTypeSlug(coverType), coverTypeSlug(type))}
                >
                  {coverTypeName(type)}
                </FilterChip>
              ))}
            </div>
            {model && availableTypes.length < coverTypes.length && (
              <p className="filter-note text-body-secondary mt-3 mb-0">
                Covers for the {model} come in {coverTypeList(availableTypes)} only.
              </p>
            )}
          </>
        );
      case 'style':
        return (
          <div className="d-flex flex-wrap gap-2">
            {categories.map((c) => (
              <FilterChip
                key={c.id}
                active={style?.id === c.id}
                meta={styleCounts[c.slug]}
                disabled={styleCounts[c.slug] === 0}
                onClick={() => pick('style', style?.slug, c.slug)}
              >
                {c.name}
              </FilterChip>
            ))}
          </div>
        );
      case 'offers':
        return (
          <div className="d-flex flex-wrap gap-2">
            {OFFERS.map((o) => (
              <FilterChip
                key={o.value}
                active={offer?.value === o.value}
                meta={offerCounts[o.value]}
                disabled={offerCounts[o.value] === 0}
                onClick={() => pick('sale', offer?.value, o.value)}
              >
                {o.label}
              </FilterChip>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  // No category group until the admin has made some
  const groups = GROUP_ORDER.filter((id) => (!only || id === only) && (id !== 'style' || categories.length > 0));

  return groups.map((id) => (
    <FilterGroup
      key={id}
      title={FILTER_GROUPS[id].title}
      value={groupValues[id]}
      bare={Boolean(only)}
      open={!closed[id]}
      onToggle={collapsible ? () => setClosed((c) => ({ ...c, [id]: !c[id] })) : undefined}
    >
      {renderGroup(id)}
    </FilterGroup>
  ));
}

export default memo(FilterPanel);
