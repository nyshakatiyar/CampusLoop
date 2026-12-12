import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageContainer from '../components/layout/PageContainer';
import ListingForm from '../components/marketplace/ListingForm';
import { createListing, getListing, updateListing } from '../api/listingApi';
import { getApiError } from '../api/client';
import { ErrorState } from '../components/ui/States';
import useAuth from '../hooks/useAuth';

export default function ListingFormPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const editing = mode === 'edit';
  const [loadState, setLoadState] = useState({ key: '', listing: null, error: '' });
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [retry, setRetry] = useState(0);
  const loadKey = `${id || 'new'}:${user?.id || ''}:${retry}`;
  const loading = editing && loadState.key !== loadKey;
  const loadError = loadState.key === loadKey ? loadState.error : '';
  const loadedListing = loadState.key === loadKey ? loadState.listing : null;

  useEffect(() => {
    if (!editing) return undefined;
    let active = true;
    const controller = new AbortController();
    getListing(id, { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        if (!data.listing?.owner?.id || data.listing.owner.id !== user?.id) {
          setLoadState({ key: loadKey, listing: null, error: 'Only the owner of this listing can edit it.' });
        } else {
          setLoadState({ key: loadKey, listing: data.listing, error: '' });
        }
      })
      .catch((error) => {
        if (active && error.code !== 'ERR_CANCELED') {
          setLoadState({ key: loadKey, listing: null, error: getApiError(error).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [editing, id, loadKey, user?.id]);

  const submit = async (details) => {
    setSubmitting(true);
    setServerError('');
    setFieldErrors({});
    const payload = {
      ...details,
      ...(details.imageUrl ? {} : { imageUrl: null }),
    };
    try {
      const response = editing
        ? await updateListing(id, payload)
        : await createListing(payload);
      toast.success(editing ? 'Your listing has been updated.' : 'Your listing is live.');
      navigate(`/listings/${response.listing.id}`, { replace: true });
    } catch (error) {
      const apiError = getApiError(error);
      setServerError(apiError.message);
      setFieldErrors(Object.fromEntries(apiError.fieldErrors.map(({ field, message }) => [field, message])));
    } finally {
      setSubmitting(false);
    }
  };

  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerError('');
  };

  return (
    <PageContainer className="listing-form-page">
      <Link className="back-link" to={editing && loadedListing ? `/listings/${loadedListing.id}` : '/marketplace'}><ArrowLeft size={16} /> {editing ? 'Back to listing' : 'Back to marketplace'}</Link>
      <div className="listing-form-heading">
        <span className="eyebrow">{editing ? 'Keep your listing up to date' : 'Pass something on'}</span>
        <h1>{editing ? 'Edit your listing.' : 'Put a good thing in the loop.'}</h1>
        <p>{editing ? 'Update the details students see on campus.' : 'Share an item with students in your campus community.'}</p>
      </div>
      {loading ? (
        <div className="listing-form-loading" role="status">Loading listing details…</div>
      ) : loadError ? (
        <ErrorState title="This listing can’t be edited">
          {loadError} <button type="button" className="inline-retry" onClick={() => setRetry((current) => current + 1)}>Try again</button> <Link className="text-link" to="/my-listings">Return to your listings</Link>
        </ErrorState>
      ) : editing && loadedListing.status === 'RESERVED' ? (
        <ErrorState title="This listing is reserved">Reserved listings cannot be modified while an exchange is in progress.</ErrorState>
      ) : (
        <ListingForm
          key={loadedListing?.id || 'new-listing'}
          listing={loadedListing}
          onSubmit={submit}
          submitting={submitting}
          serverError={serverError}
          fieldErrors={fieldErrors}
          onFieldChange={clearFieldError}
        />
      )}
    </PageContainer>
  );
}
