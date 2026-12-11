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

export default function StatusBadge({ status }) {
  return <span className={`status-badge ${statusClass[status] || 'badge-muted'}`}>{status}</span>;
}
