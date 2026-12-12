import { useState } from 'react';
import {
  Bike,
  BookOpen,
  Calculator,
  Laptop,
  Microscope,
  Package,
  Pencil,
  Sofa,
} from 'lucide-react';

const categoryIcons = {
  TEXTBOOKS: BookOpen,
  ELECTRONICS: Laptop,
  CALCULATORS: Calculator,
  LAB_EQUIPMENT: Microscope,
  BICYCLES: Bike,
  FURNITURE: Sofa,
  STATIONERY: Pencil,
  OTHER: Package,
};

export default function ListingImage({ listing, className = '', loading = 'lazy', children }) {
  const [failedUrl, setFailedUrl] = useState('');
  const imageUrl = listing.imageUrl || '';
  const showFallback = !imageUrl || failedUrl === imageUrl;
  const CategoryIcon = categoryIcons[listing.category] || Package;

  return (
    <div className={`listing-image ${className}`}>
      {showFallback && (
        <span className="listing-image-fallback" aria-hidden="true">
          <CategoryIcon size={48} strokeWidth={1.5} />
        </span>
      )}
      {!showFallback && (
        <img
          src={imageUrl}
          alt={listing.title}
          loading={loading}
          onError={() => setFailedUrl(imageUrl)}
        />
      )}
      {children}
    </div>
  );
}
