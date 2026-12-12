const statusClass = {
  ACTIVE: 'badge-active',
  RESERVED: 'badge-reserved',
  UNAVAILABLE: 'badge-muted',
  PENDING: 'badge-pending',
  ACCEPTED: 'badge-active',
  REJECTED: 'badge-muted',
  CANCELLED: 'badge-muted',
  COMPLETED: 'badge-completed',
};

const statusLabel = {
  ACTIVE: 'Available',
  RESERVED: 'Reserved',
  UNAVAILABLE: 'Unavailable',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Declined',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
};

export default function StatusBadge({ status }) {
  return <span className={`status-badge ${statusClass[status] || 'badge-muted'}`}>{statusLabel[status] || status}</span>;
}
