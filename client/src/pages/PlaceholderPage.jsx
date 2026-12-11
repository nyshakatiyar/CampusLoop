import { ArrowLeft, CircleDashed, Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';

export default function PlaceholderPage({ title, description }) {
  return (
    <PageContainer className="placeholder-page">
      <div className="placeholder-card">
        <span className="eyebrow"><CircleDashed size={15} /> Coming in Phase 2</span>
        <div className="placeholder-icon"><Sprout size={28} /></div>
        <h1>{title}</h1>
        <p>{description}</p>
        <Link className="text-link" to="/"><ArrowLeft size={16} /> Back to CampusLoop</Link>
      </div>
    </PageContainer>
  );
}
