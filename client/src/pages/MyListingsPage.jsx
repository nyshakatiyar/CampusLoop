import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import ListingCard from '../components/marketplace/ListingCard';
import { EmptyState, ErrorState } from '../components/ui/States';
import { getDashboard } from '../api/dashboardApi';
import { getApiError } from '../api/client';

export default function MyListingsPage() {
  const [state, setState] = useState({ key: '', listings: [], limit: 20, error: '' });
  const [retry, setRetry] = useState(0);
  const fetchKey = String(retry);
  const listings = state.key === fetchKey ? state.listings : [];
  const limit = state.key === fetchKey ? state.limit : 20;
  const loading = state.key !== fetchKey;
  const error = state.key === fetchKey ? state.error : '';

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    getDashboard(20, { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setState({ key: fetchKey, listings: data.recentOwnedListings, limit: data.recentLimit, error: '' });
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setState({ key: fetchKey, listings: [], limit: 20, error: getApiError(requestError).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchKey]);

  return (
    <PageContainer className="my-listings-page">
      <header className="page-heading-row">
        <div><span className="eyebrow">Your corner of the marketplace</span><h1>My listings.</h1><p>Keep track of the things you’ve shared.</p></div>
        <Link className="button button-primary" to="/listings/new">Post an item <ArrowRight size={16} /></Link>
      </header>
      <div className="listing-limit-banner">This page shows up to {limit} of your most recent owned listings. Older listings are not available through the current backend API.</div>
      {loading ? (
        <div className="listing-form-loading" role="status">Loading your listings…</div>
      ) : error ? (
        <ErrorState title="Your listings couldn’t load">{error} <button className="inline-retry" type="button" onClick={() => setRetry((current) => current + 1)}>Try again</button></ErrorState>
      ) : listings.length ? (
        <div className="listing-grid">{listings.slice(0, limit).map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
      ) : (
        <EmptyState title="You haven’t listed anything yet"><Link className="text-link" to="/listings/new">Share your first item <ArrowRight size={15} /></Link></EmptyState>
      )}
    </PageContainer>
  );
}
