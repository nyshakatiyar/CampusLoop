import { useEffect, useState } from 'react';
import { ArrowRight, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import RequestCard from '../components/marketplace/RequestCard';
import { EmptyState, ErrorState } from '../components/ui/States';
import { getMyRequests, acceptExchangeRequest, rejectExchangeRequest, cancelExchangeRequest, completeExchangeRequest } from '../api/requestApi';
import { getApiError } from '../api/client';
import useAuth from '../hooks/useAuth';
import { REQUEST_STATUSES } from '../utils/marketplace';
import toast from 'react-hot-toast';

const actionMethods = {
  accept: acceptExchangeRequest,
  reject: rejectExchangeRequest,
  cancel: cancelExchangeRequest,
  complete: completeExchangeRequest,
};

const actionDetails = {
  accept: { title: 'Accept this request?', description: 'This will reserve your listing and decline other pending requests for the same item.', confirmLabel: 'Accept request' },
  reject: { title: 'Decline this request?', description: 'The requester will see that this request was declined.', confirmLabel: 'Decline request', destructive: true },
  cancel: { title: 'Cancel this request?', description: 'This request will be cancelled. If it was accepted, the listing reservation will be released.', confirmLabel: 'Cancel request', destructive: true },
  complete: { title: 'Mark this exchange complete?', description: 'The request will be marked complete. A sold or donated listing will become unavailable; a borrowed item becomes available again.', confirmLabel: 'Complete exchange' },
};

export default function RequestsPage() {
  const { user } = useAuth();
  const [direction, setDirection] = useState('incoming');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [requestState, setRequestState] = useState({ key: '', data: null, error: '' });
  const [retry, setRetry] = useState(0);
  const [confirmation, setConfirmation] = useState(null);
  const [mutationId, setMutationId] = useState('');
  const [mutationError, setMutationError] = useState('');
  const fetchKey = `${page}:${retry}:${status}:${direction}`;
  const data = requestState.key === fetchKey ? requestState.data : null;
  const loading = requestState.key !== fetchKey;
  const error = requestState.key === fetchKey ? requestState.error : '';

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    getMyRequests({ page, limit: 12, ...(status ? { status } : {}) }, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        const totalPagesForDirection = response.pagination[direction].totalPages;
        if (page > Math.max(1, totalPagesForDirection)) {
          setPage(Math.max(1, totalPagesForDirection));
        }
        setRequestState({ key: fetchKey, data: response, error: '' });
      })
      .catch((requestError) => {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setRequestState({ key: fetchKey, data: null, error: getApiError(requestError).message });
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [direction, fetchKey, page, retry, status]);

  const currentRequests = data?.[direction] || [];
  const pagination = data?.pagination?.[direction];
  const totalPages = pagination?.totalPages || 0;
  const total = pagination?.total || 0;

  const requestConfirmation = (exchangeRequest, action) => {
    setMutationError('');
    setConfirmation({ id: exchangeRequest.id, action, details: actionDetails[action] });
  };

  const runConfirmedAction = async () => {
    if (!confirmation || mutationId) return;
    const { id, action } = confirmation;
    setMutationId(id);
    setMutationError('');
    try {
      await actionMethods[action](id);
      toast.success(action === 'accept' ? 'Request accepted.' : action === 'reject' ? 'Request declined.' : action === 'cancel' ? 'Request cancelled.' : 'Exchange marked complete.');
      setConfirmation(null);
      setRetry((current) => current + 1);
    } catch (actionError) {
      setMutationError(getApiError(actionError).message);
      setConfirmation(null);
      setRetry((current) => current + 1);
    } finally {
      setMutationId('');
    }
  };

  const getActions = (exchangeRequest) => {
    const isOwner = exchangeRequest.owner?.id === user?.id;
    const isRequester = exchangeRequest.requester?.id === user?.id;
    const controls = [];
    if (isOwner && exchangeRequest.status === 'PENDING') {
      controls.push(<Button key="accept" type="button" disabled={Boolean(mutationId)} onClick={() => requestConfirmation(exchangeRequest, 'accept')}>Accept</Button>);
      controls.push(<Button key="reject" type="button" variant="secondary" disabled={Boolean(mutationId)} onClick={() => requestConfirmation(exchangeRequest, 'reject')}>Decline</Button>);
    }
    if (
      (exchangeRequest.status === 'PENDING' && isRequester) ||
      (exchangeRequest.status === 'ACCEPTED' && (isRequester || isOwner))
    ) {
      controls.push(<Button key="cancel" type="button" variant="quiet" disabled={Boolean(mutationId)} onClick={() => requestConfirmation(exchangeRequest, 'cancel')}>Cancel</Button>);
    }
    if (isOwner && exchangeRequest.status === 'ACCEPTED') {
      controls.push(<Button key="complete" type="button" variant="secondary" disabled={Boolean(mutationId)} onClick={() => requestConfirmation(exchangeRequest, 'complete')}>Mark complete</Button>);
    }
    return controls.length ? controls : null;
  };

  return (
    <PageContainer className="requests-page">
      <header className="page-heading-row">
        <div><span className="eyebrow">Make good things happen</span><h1>Exchange requests.</h1><p>Keep track of what’s coming in and what you’ve asked for.</p></div>
        <span className="request-heading-icon" aria-hidden="true"><Inbox size={23} /></span>
      </header>

      {mutationError && <p className="form-error request-mutation-error" role="alert">{mutationError}</p>}

      <div className="request-list-controls">
        <div className="request-tabs" role="group" aria-label="Request direction">
          <button type="button" aria-pressed={direction === 'incoming'} className={direction === 'incoming' ? 'request-tab-active' : ''} onClick={() => { setDirection('incoming'); setPage(1); }}>
            Incoming <span>{data?.pagination?.incoming?.total ?? '—'}</span>
          </button>
          <button type="button" aria-pressed={direction === 'outgoing'} className={direction === 'outgoing' ? 'request-tab-active' : ''} onClick={() => { setDirection('outgoing'); setPage(1); }}>
            Sent by you <span>{data?.pagination?.outgoing?.total ?? '—'}</span>
          </button>
        </div>
        <div className="request-status-filter">
          <label htmlFor="request-status">Filter by status</label>
          <select id="request-status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {REQUEST_STATUSES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="request-skeleton-list" aria-busy="true"><span /><span /><span /><p className="sr-only" role="status">Loading exchange requests</p></div>
      ) : error ? (
        <ErrorState title="Your requests couldn’t load">{error} <button type="button" className="inline-retry" onClick={() => setRetry((current) => current + 1)}>Try again</button></ErrorState>
      ) : currentRequests.length ? (
        <>
          <p className="requests-result-count">{total} {total === 1 ? 'request' : 'requests'} in this view</p>
          <div className="request-list">
            {currentRequests.map((exchangeRequest) => (
              <RequestCard
                key={exchangeRequest.id}
                exchangeRequest={exchangeRequest}
                direction={direction}
                actions={getActions(exchangeRequest)}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Request pages">
              <Button variant="secondary" disabled={page <= 1 || Boolean(mutationId)} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
              <Button variant="secondary" disabled={page >= totalPages || Boolean(mutationId)} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState title={status ? 'No requests with this status' : direction === 'incoming' ? 'No incoming requests yet' : 'No requests sent yet'}>
          {status ? 'Choose another status filter to see more requests.' : direction === 'incoming' ? 'When someone asks about one of your listings, you’ll find it here.' : <>Explore items on your campus and send a request to get started. <Link className="text-link" to="/marketplace">Browse marketplace <ArrowRight size={15} /></Link></>}
        </EmptyState>
      )}

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.details.title}
        description={confirmation?.details.description}
        confirmLabel={confirmation?.details.confirmLabel}
        destructive={confirmation?.details.destructive}
        busy={Boolean(mutationId)}
        onCancel={() => setConfirmation(null)}
        onConfirm={runConfirmedAction}
      />
    </PageContainer>
  );
}
