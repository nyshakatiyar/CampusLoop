import { AlertCircle, Inbox } from 'lucide-react';

export function EmptyState({ title, children }) {
  return (
    <div className="state-card">
      <span className="state-icon"><Inbox size={22} /></span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', children }) {
  return (
    <div className="state-card state-error" role="alert">
      <span className="state-icon"><AlertCircle size={22} /></span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}
