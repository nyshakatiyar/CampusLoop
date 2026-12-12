import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, MapPin, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '../components/ui/States';
import StatusBadge from '../components/ui/StatusBadge';
import { deleteListing, getListing } from '../api/listingApi';
import { createExchangeRequest } from '../api/requestApi';
import { getApiError } from '../api/client';
import useAuth from '../hooks/useAuth';
import { categoryLabel, conditionLabel, formatDate, formatPrice, typeLabel, localDateToIso, todayDateInputValue } from '../utils/marketplace';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [listingState, setListingState] = useState({ key: '', listing: null, error: '' });
  const [retry, setRetry] = useState(0);
  const fetchKey = `${id}:${retry}`;
  const loading = listingState.key !== fetchKey;
  const listing = listingState.key === fetchKey ? listingState.listing : null;
  const error = listingState.key === fetchKey ? listingState.error : '';
  const [message, setMessage] = useState('');
  const [requestedFrom, setRequestedFrom] = useState('');
  const [requestedUntil, setRequestedUntil] = useState('');
  const [requestError, setRequestError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    getListing(id, { signal: controller.signal })
      .then((data) => {
        if (active) setListingState({ key: fetchKey, listing: data.listing, error: '' });
      })
      .catch((fetchError) => {
        if (active && fetchError.code !== 'ERR_CANCELED') {
          setListingState({ key: fetchKey, listing: null, error: getApiError(fetchError).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchKey, id]);

  const isOwner = Boolean(listing?.owner?.id && user?.id && listing.owner.id === user.id);
  const requestable = listing?.status === 'ACTIVE' && !isOwner;

  const submitRequest = async (event) => {
    event.preventDefault();
    setRequestError('');
    if (listing.type === 'BORROW' && (!requestedFrom || !requestedUntil)) {
      setRequestError('Choose both dates for your borrowing period.');
      return;
    }
    if (requestedFrom && requestedUntil && requestedUntil <= requestedFrom) {
      setRequestError('The return date must be after the start date.');
      return;
    }
    setSubmitting(true);
    try {
      await createExchangeRequest(listing.id, {
        message: message.trim(),
        ...(listing.type === 'BORROW' ? {
          requestedFrom: localDateToIso(requestedFrom),
          requestedUntil: localDateToIso(requestedUntil),
        } : {}),
      });
      toast.success('Your request was sent.');
      navigate('/requests');
    } catch (requestFailure) {
      setRequestError(getApiError(requestFailure).message);
    } finally {
      setSubmitting(false);
    }
  };

  const removeListing = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteListing(listing.id);
      toast.success('Listing deleted.');
      navigate('/my-listings', { replace: true });
    } catch (deleteFailure) {
      setDeleteError(getApiError(deleteFailure).message);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PageContainer className="listing-page"><div className="detail-skeleton" aria-busy="true"><span /><span /><span /><p className="sr-only" role="status">Loading listing details</p></div></PageContainer>;
  }
  if (error) {
    return <PageContainer className="listing-page"><ErrorState title="We couldn’t load this listing">{error} <button type="button" className="inline-retry" onClick={() => setRetry((current) => current + 1)}>Try again</button> <Link className="text-link" to="/marketplace"><ArrowLeft size={15} /> Back to marketplace</Link></ErrorState></PageContainer>;
  }
  if (!listing) {
    return <PageContainer className="listing-page"><EmptyState title="This listing is no longer available"><Link className="text-link" to="/marketplace">Return to marketplace</Link></EmptyState></PageContainer>;
  }

  return (
    <PageContainer className="listing-page">
      <Link className="back-link" to="/marketplace"><ArrowLeft size={16} /> Back to marketplace</Link>
      {deleteError && <p className="form-error listing-inline-error" role="alert">{deleteError}</p>}
      <article className="listing-detail">
        <div className="listing-detail-image">
          <span className="listing-image-placeholder" aria-hidden="true">CL</span>
          {listing.imageUrl && <img src={listing.imageUrl} alt={listing.title} onError={(event) => { event.currentTarget.hidden = true; }} />}
          <div className="listing-detail-image-badges">
            <StatusBadge status={listing.status} />
            <span className="listing-type-pill">{typeLabel(listing.type)}</span>
          </div>
        </div>
        <div className="listing-detail-content">
          <div className="listing-detail-topline"><span className="eyebrow">{categoryLabel(listing.category)}</span><span className="listing-detail-condition">{conditionLabel(listing.condition)}</span></div>
          <h1>{listing.title}</h1>
          <p className="listing-detail-price">{formatPrice(listing)}</p>
          <p className="listing-detail-description">{listing.description}</p>
          <div className="listing-detail-facts">
            <span><MapPin size={16} aria-hidden="true" /> {listing.campus}</span>
            {listing.availableUntil && <span><CalendarDays size={16} aria-hidden="true" /> Available until {formatDate(listing.availableUntil)}</span>}
            <span><ShieldCheck size={16} aria-hidden="true" /> Shared by {listing.owner?.name || 'Name unavailable'}</span>
          </div>
          {isOwner ? (
            <div className="listing-owner-actions">
              <p>This is your listing.</p>
              <div>
                  {listing.status === 'RESERVED'
                    ? <Button variant="secondary" type="button" disabled><Pencil size={15} aria-hidden="true" /> Edit listing</Button>
                    : <Link className="button button-secondary" to={`/listings/${listing.id}/edit`}><Pencil size={15} aria-hidden="true" /> Edit listing</Link>}
                <Button variant="quiet" type="button" disabled={listing.status === 'RESERVED'} onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={15} aria-hidden="true" /> Delete
                </Button>
              </div>
            </div>
          ) : requestable ? (
            <form className="request-form" onSubmit={submitRequest} noValidate>
              <h2>Interested? Send a request.</h2>
              {requestError && <p className="form-error" role="alert">{requestError}</p>}
              {listing.type === 'BORROW' && (
                <div className="borrow-date-fields">
                  <div className="field">
                    <label className="field-label" htmlFor="requested-from">Borrow from</label>
                    <input className="text-input" id="requested-from" type="date" min={todayDateInputValue()} max={listing.availableUntil ? listing.availableUntil.slice(0, 10) : undefined} value={requestedFrom} onChange={(event) => setRequestedFrom(event.target.value)} required />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="requested-until">Return by</label>
                    <input className="text-input" id="requested-until" type="date" min={requestedFrom || todayDateInputValue()} max={listing.availableUntil ? listing.availableUntil.slice(0, 10) : undefined} value={requestedUntil} onChange={(event) => setRequestedUntil(event.target.value)} required />
                  </div>
                </div>
              )}
              <div className="field">
                <label className="field-label" htmlFor="request-message">Message <span className="field-optional">(optional)</span></label>
                <textarea className="text-input listing-textarea request-message-input" id="request-message" rows="3" maxLength="500" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Introduce yourself or share a pickup detail." />
              </div>
              <Button type="submit" loading={submitting}>Send request</Button>
            </form>
          ) : !isAuthenticated ? (
            <div className="listing-unavailable-note"><p>Sign in to request this item.</p><Link className="button button-primary" to="/login" state={{ from: { pathname: `/listings/${listing.id}` } }}>Log in to continue</Link></div>
          ) : (
            <div className="listing-unavailable-note"><p>This listing is not currently accepting requests.</p></div>
          )}
        </div>
      </article>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this listing?"
        description="This action cannot be undone. Listings with request history cannot be deleted."
        confirmLabel="Delete listing"
        destructive
        busy={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={removeListing}
      />
    </PageContainer>
  );
}
