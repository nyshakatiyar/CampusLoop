import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../ui/StatusBadge';
import ListingImage from './ListingImage';
import { categoryLabel, conditionLabel, formatPrice, typeLabel } from '../../utils/marketplace';

export default function ListingCard({ listing }) {
  return (
    <article className="listing-card">
      <Link
        className="listing-card-link"
        to={`/listings/${listing.id}`}
        aria-label={`View ${listing.title}`}
      >
        <ListingImage listing={listing} className="listing-card-image">
          <span className="listing-type-pill">{typeLabel(listing.type)}</span>
          {listing.status && <StatusBadge status={listing.status} />}
        </ListingImage>
        <div className="listing-card-body">
          <div className="listing-card-category">{categoryLabel(listing.category)}</div>
          <h2>{listing.title}</h2>
          <div className="listing-card-meta">
            <span>{conditionLabel(listing.condition)}</span>
            <span className="listing-card-dot" aria-hidden="true" />
            <span className="listing-campus"><MapPin size={13} aria-hidden="true" />{listing.campus}</span>
          </div>
          <div className="listing-card-bottom">
            <strong>{formatPrice(listing)}</strong>
            <span className="listing-card-open">View item <ArrowUpRight size={15} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
