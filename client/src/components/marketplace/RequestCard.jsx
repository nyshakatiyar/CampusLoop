import { Link } from 'react-router-dom';
import StatusBadge from '../ui/StatusBadge';
import { formatDate, formatPrice } from '../../utils/marketplace';

export default function RequestCard({ exchangeRequest, direction, actions }) {
  const otherParty = direction === 'incoming'
    ? exchangeRequest.requester
    : exchangeRequest.owner;

  return (
    <article className="request-card">
      <div className="request-card-top">
        <div>
          <span className="request-kicker">{direction === 'incoming' ? 'Incoming request' : 'Your request'}</span>
          <h2>
            {exchangeRequest.listing?.id ? (
              <Link to={`/listings/${exchangeRequest.listing.id}`}>
                {exchangeRequest.listing.title}
              </Link>
            ) : exchangeRequest.listing?.title || 'Listing unavailable'}
          </h2>
        </div>
        <StatusBadge status={exchangeRequest.status} />
      </div>
      <div className="request-card-details">
        <span>{direction === 'incoming' ? 'From' : 'Owner'}: {otherParty?.name || 'Name unavailable'}</span>
        <span>{exchangeRequest.listing ? formatPrice(exchangeRequest.listing) : ''}</span>
        <span>Requested {formatDate(exchangeRequest.createdAt)}</span>
        {exchangeRequest.requestedFrom && (
          <span>
            Borrowing: {formatDate(exchangeRequest.requestedFrom)} – {formatDate(exchangeRequest.requestedUntil)}
          </span>
        )}
      </div>
      {exchangeRequest.message && <p className="request-message">“{exchangeRequest.message}”</p>}
      {actions && ['PENDING', 'ACCEPTED'].includes(exchangeRequest.status) && (
        <div className="request-card-actions">{actions}</div>
      )}
    </article>
  );
}
