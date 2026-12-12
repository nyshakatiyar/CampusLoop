export const LISTING_CATEGORIES = [
  ['TEXTBOOKS', 'Textbooks'],
  ['ELECTRONICS', 'Electronics'],
  ['CALCULATORS', 'Calculators'],
  ['LAB_EQUIPMENT', 'Lab equipment'],
  ['BICYCLES', 'Bicycles'],
  ['FURNITURE', 'Furniture'],
  ['STATIONERY', 'Stationery'],
  ['OTHER', 'Other'],
];

export const LISTING_CONDITIONS = [
  ['NEW', 'New'],
  ['LIKE_NEW', 'Like new'],
  ['GOOD', 'Good'],
  ['FAIR', 'Fair'],
];

export const LISTING_TYPES = [
  ['SELL', 'For sale'],
  ['BORROW', 'Borrow'],
  ['DONATE', 'Free to take'],
];

export const REQUEST_STATUSES = [
  ['PENDING', 'Pending'],
  ['ACCEPTED', 'Accepted'],
  ['REJECTED', 'Rejected'],
  ['CANCELLED', 'Cancelled'],
  ['COMPLETED', 'Completed'],
];

const labelFrom = (options, value) =>
  options.find(([key]) => key === value)?.[1] || value;

export const categoryLabel = (value) => labelFrom(LISTING_CATEGORIES, value);
export const conditionLabel = (value) => labelFrom(LISTING_CONDITIONS, value);
export const typeLabel = (value) => labelFrom(LISTING_TYPES, value);

export const formatPrice = (listing) => {
  if (listing.type === 'BORROW' || listing.type === 'DONATE') return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(listing.price);
};

export const formatDate = (value, options = { dateStyle: 'medium' }) =>
  value ? new Intl.DateTimeFormat('en-IN', options).format(new Date(value)) : '';

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
};

export const localDateToIso = (value) =>
  value ? new Date(`${value}T00:00:00.000Z`).toISOString() : '';

export const todayDateInputValue = () => {
  const localDate = new Date();
  localDate.setDate(localDate.getDate() + 1);
  return toDateInputValue(localDate);
};
