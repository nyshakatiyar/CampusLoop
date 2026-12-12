export default function ListingSkeleton({ count = 6 }) {
  return (
    <div className="listing-grid" aria-label="Loading listings" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="listing-skeleton" key={index}>
          <span className="skeleton-block skeleton-image" />
          <span className="skeleton-block skeleton-short" />
          <span className="skeleton-block skeleton-title" />
          <span className="skeleton-block skeleton-meta" />
          <span className="skeleton-block skeleton-price" />
        </div>
      ))}
      <span className="sr-only" role="status">Loading marketplace listings</span>
    </div>
  );
}
