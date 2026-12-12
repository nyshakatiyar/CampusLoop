export const DEMO_CAMPUS = 'Manipal University Jaipur';

export const demoAccounts = [
  { name: 'Aarav Sharma', email: 'aarav.demo@example.com' },
  { name: 'Meera Gupta', email: 'meera.demo@example.com' },
  { name: 'Rohan Verma', email: 'rohan.demo@example.com' },
];

export const demoListings = [
  {
    key: 'operating-systems-textbook',
    ownerEmail: 'aarav.demo@example.com',
    title: 'Operating Systems Textbook',
    category: 'TEXTBOOKS',
    type: 'SELL',
    condition: 'GOOD',
    price: 450,
    description: 'Operating Systems textbook suitable for CSE students. Contains a few highlighted chapters but all pages are intact.',
  },
  {
    key: 'casio-scientific-calculator',
    ownerEmail: 'meera.demo@example.com',
    title: 'Casio Scientific Calculator',
    category: 'CALCULATORS',
    type: 'SELL',
    condition: 'LIKE_NEW',
    price: 650,
    description: 'Fully functional scientific calculator suitable for engineering examinations. Includes its protective cover.',
  },
  {
    key: 'white-lab-coat',
    ownerEmail: 'meera.demo@example.com',
    title: 'White Lab Coat',
    category: 'LAB_EQUIPMENT',
    type: 'DONATE',
    condition: 'GOOD',
    price: 0,
    description: 'Clean medium-sized laboratory coat available for a junior student.',
  },
  {
    key: 'campus-bicycle',
    ownerEmail: 'aarav.demo@example.com',
    title: 'Campus Bicycle',
    category: 'BICYCLES',
    type: 'SELL',
    condition: 'GOOD',
    price: 2500,
    description: 'Well-maintained bicycle with working brakes and tyres. Ideal for daily campus travel.',
  },
  {
    key: 'engineering-mathematics-textbook',
    ownerEmail: 'aarav.demo@example.com',
    title: 'Engineering Mathematics Textbook',
    category: 'TEXTBOOKS',
    type: 'BORROW',
    condition: 'GOOD',
    price: 0,
    description: 'Engineering Mathematics textbook available for borrowing during semester examinations.',
    availableUntilDays: 60,
  },
  {
    key: 'led-study-lamp',
    ownerEmail: 'rohan.demo@example.com',
    title: 'LED Study Lamp',
    category: 'ELECTRONICS',
    type: 'SELL',
    condition: 'LIKE_NEW',
    price: 350,
    description: 'Adjustable LED study lamp with multiple brightness settings, ideal for hostel rooms.',
  },
  {
    key: 'engineering-drawing-kit',
    ownerEmail: 'meera.demo@example.com',
    title: 'Engineering Drawing Kit',
    category: 'STATIONERY',
    type: 'BORROW',
    condition: 'GOOD',
    price: 0,
    description: 'Complete engineering drawing kit containing compass, divider, ruler and drawing instruments.',
    availableUntilDays: 45,
  },
  {
    key: 'foldable-laptop-table',
    ownerEmail: 'aarav.demo@example.com',
    title: 'Foldable Laptop Table',
    category: 'FURNITURE',
    type: 'SELL',
    condition: 'GOOD',
    price: 400,
    description: 'Portable foldable wooden laptop table suitable for hostel study sessions.',
  },
  {
    key: 'computer-networks-textbook',
    ownerEmail: 'rohan.demo@example.com',
    title: 'Computer Networks Textbook',
    category: 'TEXTBOOKS',
    type: 'DONATE',
    condition: 'FAIR',
    price: 0,
    description: 'Computer Networks reference textbook with handwritten notes, available for donation.',
  },
  {
    key: 'wireless-mouse',
    ownerEmail: 'rohan.demo@example.com',
    title: 'Wireless Mouse',
    category: 'ELECTRONICS',
    type: 'SELL',
    condition: 'LIKE_NEW',
    price: 300,
    description: 'Compact wireless mouse with USB receiver, suitable for everyday coding and college assignments.',
  },
];

export const demoImageFiles = Object.freeze({
  'operating-systems-textbook': 'operating-systems.jpg',
  'casio-scientific-calculator': 'calculator.jpg',
  'white-lab-coat': 'lab-coat.jpg',
  'campus-bicycle': 'bicycle.jpg',
  'engineering-mathematics-textbook': 'mathematics.jpg',
  'led-study-lamp': 'study-lamp.jpg',
  'engineering-drawing-kit': 'drawing-kit.jpg',
  'foldable-laptop-table': 'laptop-table.jpg',
  'computer-networks-textbook': 'computer-networks.jpg',
  'wireless-mouse': 'wireless-mouse.jpg',
});

export const createDemoImageUrls = (baseUrl) => {
  if (!baseUrl?.trim()) return Object.freeze({});

  let parsedBaseUrl;
  try {
    parsedBaseUrl = new URL(baseUrl.trim());
  } catch {
    throw new TypeError('DEMO_IMAGE_BASE_URL must be an absolute HTTP or HTTPS URL.');
  }

  if (
    !['http:', 'https:'].includes(parsedBaseUrl.protocol)
    || parsedBaseUrl.username
    || parsedBaseUrl.password
    || parsedBaseUrl.search
    || parsedBaseUrl.hash
  ) {
    throw new TypeError('DEMO_IMAGE_BASE_URL must be an HTTP or HTTPS base URL without credentials, query, or fragment.');
  }

  const normalizedBaseUrl = parsedBaseUrl.href.replace(/\/+$/, '');
  return Object.freeze(Object.fromEntries(
    Object.entries(demoImageFiles).map(([key, filename]) => [
      key,
      `${normalizedBaseUrl}/${filename}`,
    ]),
  ));
};
