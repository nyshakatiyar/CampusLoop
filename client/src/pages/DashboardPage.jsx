import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, PackageCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import ListingCard from '../components/marketplace/ListingCard';
import RequestCard from '../components/marketplace/RequestCard';
import { EmptyState, ErrorState } from '../components/ui/States';
import { getDashboard } from '../api/dashboardApi';
import { getApiError } from '../api/client';
import useAuth from '../hooks/useAuth';
import { formatDate } from '../utils/marketplace';

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboardState, setDashboardState] = useState({ key: '', data: null, error: '' });
  const [retry, setRetry] = useState(0);
  const fetchKey = String(retry);
  const dashboard = dashboardState.key === fetchKey ? dashboardState.data : null;
  const error = dashboardState.key === fetchKey ? dashboardState.error : '';
  const loading = dashboardState.key !== fetchKey;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    getDashboard(20, { signal: controller.signal })
      .then((data) => {
        if (active) setDashboardState({ key: fetchKey, data, error: '' });
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setDashboardState({ key: fetchKey, data: null, error: getApiError(requestError).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchKey]);

  if (loading) {
    return <PageContainer className="dashboard-page"><div className="dashboard-loading" role="status">Gathering your campus activity…</div></PageContainer>;
  }
  if (error) {
    return (
      <PageContainer className="dashboard-page">
        <ErrorState title="Your dashboard couldn’t load">{error} <button className="inline-retry" type="button" onClick={() => setRetry((current) => current + 1)}>Try again</button></ErrorState>
      </PageContainer>
    );
  }
  if (!dashboard) return null;

  const { profile, counts, recentOwnedListings, recentIncomingRequests, recentOutgoingRequests, recentLimit } = dashboard;
  const name = profile?.name || user?.name || 'Student';

  return (
    <PageContainer className="dashboard-page">
      <header className="dashboard-welcome">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> Your CampusLoop</span>
          <h1>Good to see you, <span>{name.split(' ')[0]}.</span></h1>
          <p>Here’s what’s happening in your campus loop.</p>
        </div>
        <Link className="button button-primary" to="/listings/new">Share an item <ArrowRight size={16} /></Link>
      </header>

      <section className="profile-summary" aria-label="Your profile">
        <div className="profile-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div>
        <div className="profile-summary-main">
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
        </div>
        <div className="profile-campus"><span>Campus</span><strong>{profile.campus}</strong></div>
        <div className="profile-joined"><span>On CampusLoop since</span><strong>{formatDate(profile.createdAt, { month: 'long', year: 'numeric' })}</strong></div>
      </section>

      <section className="dashboard-stats" aria-label="Your activity at a glance">
        <article className="dashboard-stat"><span className="dashboard-stat-icon"><BookOpen size={19} /></span><span className="dashboard-stat-label">Your listings</span><strong>{counts.totalOwnedListings}</strong><small>{counts.activeListings} available · {counts.reservedListings} reserved · {counts.unavailableListings} unavailable</small></article>
        <article className="dashboard-stat"><span className="dashboard-stat-icon stat-lime"><Clock3 size={19} /></span><span className="dashboard-stat-label">Incoming requests</span><strong>{counts.incomingPendingRequests}</strong><small>Waiting for your response</small></article>
        <article className="dashboard-stat"><span className="dashboard-stat-icon stat-gold"><PackageCheck size={19} /></span><span className="dashboard-stat-label">Your pending requests</span><strong>{counts.outgoingPendingRequests}</strong><small>Requests you’ve sent</small></article>
        <article className="dashboard-stat"><span className="dashboard-stat-icon stat-soft"><CheckCircle2 size={19} /></span><span className="dashboard-stat-label">Completed exchanges</span><strong>{counts.completedExchanges}</strong><small>{counts.acceptedRequests} currently accepted</small></article>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">Things you’re sharing</span><h2>Your recent listings</h2></div>
          <Link className="text-link" to="/my-listings">View my listings <ArrowRight size={15} /></Link>
        </div>
        <p className="dashboard-limit-note">Showing up to {recentLimit} of your most recent owned listings. The total count above includes all your listings.</p>
        {recentOwnedListings.length
          ? <div className="listing-grid">{recentOwnedListings.slice(0, recentLimit).map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
          : <EmptyState title="Nothing listed yet"><Link className="text-link" to="/listings/new">Post your first item <ArrowRight size={15} /></Link></EmptyState>}
      </section>

      <section className="dashboard-activity-grid">
        <div className="dashboard-section dashboard-activity-column">
          <div className="dashboard-section-heading"><div><span className="eyebrow">Your inbox</span><h2>Incoming requests</h2></div><Link className="text-link" to="/requests">Manage <ArrowRight size={15} /></Link></div>
          {recentIncomingRequests.length
            ? <div className="dashboard-request-list">{recentIncomingRequests.slice(0, 3).map((request) => <RequestCard key={request.id} exchangeRequest={request} direction="incoming" />)}</div>
            : <EmptyState title="No incoming requests">When someone requests one of your items, it’ll show up here.</EmptyState>}
        </div>
        <div className="dashboard-section dashboard-activity-column">
          <div className="dashboard-section-heading"><div><span className="eyebrow">Things you’re looking for</span><h2>Recent requests</h2></div><Link className="text-link" to="/requests">View all <ArrowRight size={15} /></Link></div>
          {recentOutgoingRequests.length
            ? <div className="dashboard-request-list">{recentOutgoingRequests.slice(0, 3).map((request) => <RequestCard key={request.id} exchangeRequest={request} direction="outgoing" />)}</div>
            : <EmptyState title="No requests sent">Browse the marketplace and request an item you need.</EmptyState>}
        </div>
      </section>
    </PageContainer>
  );
}
