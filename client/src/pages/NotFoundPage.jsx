import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';

export default function NotFoundPage() {
  return (
    <PageContainer className="not-found-page">
      <div className="not-found-card">
        <span className="not-found-icon"><Compass size={28} /></span>
        <p className="eyebrow">404 · wrong turn?</p>
        <h1>This loop doesn’t go anywhere.</h1>
        <p>That page may have moved, or it might not be part of campus life just yet.</p>
        <Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to home</Link>
      </div>
    </PageContainer>
  );
}
