import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import ListingCard from '../components/marketplace/ListingCard';
import ListingSkeleton from '../components/marketplace/ListingSkeleton';
import Button from '../components/ui/Button';
import { EmptyState, ErrorState } from '../components/ui/States';
import { browseListings } from '../api/listingApi';
import { getApiError } from '../api/client';
import { LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_TYPES } from '../utils/marketplace';

const PAGE_SIZE = 12;

function FilterSelect({ id, label, allLabel, value, options, onChange }) {
  return (
    <div className="filter-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={onChange}>
        <option value="">{allLabel}</option>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </div>
  );
}

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const querySearch = searchParams.get('search') || '';
  const [searchDraft, setSearchDraft] = useState({ source: querySearch, value: querySearch });
  const searchValue = searchDraft.source === querySearch ? searchDraft.value : querySearch;
  const [priceDraftState, setPriceDraftState] = useState({
    source: queryString,
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
  });
  const priceDraft = priceDraftState.source === queryString
    ? priceDraftState
    : {
        source: queryString,
        minPrice: searchParams.get('minPrice') || '',
        maxPrice: searchParams.get('maxPrice') || '',
      };
  const [resultState, setResultState] = useState({ key: '', data: null, error: '' });
  const [retry, setRetry] = useState(0);
  const fetchKey = `${queryString}|${retry}`;
  const result = resultState.key === fetchKey
    ? resultState.data
    : { listings: [], pagination: null };
  const error = resultState.key === fetchKey ? resultState.error : '';
  const loading = resultState.key !== fetchKey;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchValue.trim() === querySearch) return;
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (searchValue.trim()) next.set('search', searchValue.trim());
        else next.delete('search');
        next.delete('page');
        return next;
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [querySearch, searchValue, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = Object.fromEntries(new URLSearchParams(queryString));
    params.limit = PAGE_SIZE;
    browseListings(params, { signal: controller.signal })
      .then((data) => {
        if (active) setResultState({ key: fetchKey, data: { listings: data.listings, pagination: data.pagination }, error: '' });
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setResultState({ key: fetchKey, data: null, error: getApiError(requestError).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchKey, queryString]);

  const updateQuery = (key, value) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page');
      return next;
    });
  };

  const applyPriceRange = (event) => {
    event.preventDefault();
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      for (const key of ['minPrice', 'maxPrice']) {
        const value = priceDraft[key].trim();
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.delete('page');
      return next;
    });
  };

  const clearFilters = () => {
    setSearchDraft({ source: '', value: '' });
    setPriceDraftState({ source: '', minPrice: '', maxPrice: '' });
    setSearchParams({});
  };

  const page = Number(searchParams.get('page')) || 1;
  const totalPages = result.pagination?.totalPages || 0;
  const hasFilters = Boolean(queryString);
  const priceError = priceDraft.minPrice && priceDraft.maxPrice &&
    Number(priceDraft.minPrice) > Number(priceDraft.maxPrice);

  return (
    <PageContainer className="marketplace-page">
      <header className="marketplace-heading">
        <div>
          <span className="eyebrow">Good things go around</span>
          <h1>Find your next <span>good thing.</span></h1>
          <p>Useful finds, shared by students on your campus.</p>
        </div>
        <span className="marketplace-heading-mark" aria-hidden="true"><SlidersHorizontal size={22} /></span>
      </header>

      <section className="marketplace-toolbar" aria-label="Search and filter listings">
        <div className="market-search">
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="market-search">Search listings</label>
          <input
            id="market-search"
            type="search"
            maxLength="100"
            value={searchValue}
            onChange={(event) => setSearchDraft({ source: querySearch, value: event.target.value })}
            placeholder="Search books, bikes, lab gear…"
            autoComplete="off"
          />
          {searchValue && (
            <button type="button" className="search-clear" onClick={() => setSearchDraft({ source: querySearch, value: '' })} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>
        <FilterSelect id="filter-category" label="Category" allLabel="All categories" value={searchParams.get('category') || ''} options={LISTING_CATEGORIES} onChange={(event) => updateQuery('category', event.target.value)} />
        <FilterSelect id="filter-type" label="Type" allLabel="All types" value={searchParams.get('type') || ''} options={LISTING_TYPES} onChange={(event) => updateQuery('type', event.target.value)} />
        <FilterSelect id="filter-condition" label="Condition" allLabel="All conditions" value={searchParams.get('condition') || ''} options={LISTING_CONDITIONS} onChange={(event) => updateQuery('condition', event.target.value)} />
        <div className="filter-field">
          <label htmlFor="filter-sort">Sort by</label>
          <select id="filter-sort" value={searchParams.get('sort') || 'newest'} onChange={(event) => updateQuery('sort', event.target.value === 'newest' ? '' : event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
        <form className="price-filter" onSubmit={applyPriceRange}>
          <span className="price-filter-label">Price in ₹</span>
          <div className="price-filter-inputs">
            <label className="sr-only" htmlFor="filter-min-price">Minimum price</label>
            <input id="filter-min-price" type="number" min="0" step="0.01" value={priceDraft.minPrice} onChange={(event) => setPriceDraftState({ source: queryString, ...priceDraft, minPrice: event.target.value })} placeholder="Min" />
            <span aria-hidden="true">–</span>
            <label className="sr-only" htmlFor="filter-max-price">Maximum price</label>
            <input id="filter-max-price" type="number" min="0" step="0.01" value={priceDraft.maxPrice} onChange={(event) => setPriceDraftState({ source: queryString, ...priceDraft, maxPrice: event.target.value })} placeholder="Max" />
            <Button type="submit" variant="secondary" disabled={Boolean(priceError)}>Apply</Button>
          </div>
          {priceError && <span className="field-error" role="alert">Minimum price must not exceed maximum.</span>}
        </form>
        <div className="filter-field campus-filter">
          <label htmlFor="filter-campus">Campus</label>
          <input id="filter-campus" type="text" maxLength="120" value={searchParams.get('campus') || ''} onChange={(event) => updateQuery('campus', event.target.value)} placeholder="Any campus" />
        </div>
      </section>

      <div className="marketplace-results-heading">
        <div>
          <h2>Items to pass around</h2>
          {!loading && !error && result.pagination && (
            <p>{result.pagination.total} {result.pagination.total === 1 ? 'listing' : 'listings'} found</p>
          )}
        </div>
        {hasFilters && <button className="clear-filters" type="button" onClick={clearFilters}>Clear filters <X size={14} /></button>}
      </div>

      {error ? (
        <ErrorState title="We couldn’t load the marketplace">
          <span>{error} </span>
          <button type="button" className="inline-retry" onClick={() => setRetry((current) => current + 1)}>Try again</button>
        </ErrorState>
      ) : loading ? (
        <ListingSkeleton />
      ) : result.listings.length ? (
        <>
          <div className="listing-grid">
            {result.listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Marketplace pages">
              <Button variant="secondary" disabled={page <= 1} onClick={() => updateQuery('page', String(page - 1))}>Previous</Button>
              <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
              <Button variant="secondary" disabled={page >= totalPages} onClick={() => updateQuery('page', String(page + 1))}>Next</Button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState title={hasFilters ? 'No listings match those filters' : 'The marketplace is quiet for now'}>
          {hasFilters ? 'Try adjusting your search or clearing some filters.' : 'Check back soon for items shared by students on your campus.'}
          {hasFilters && <button type="button" className="inline-retry" onClick={clearFilters}>Clear all filters</button>}
        </EmptyState>
      )}
    </PageContainer>
  );
}
