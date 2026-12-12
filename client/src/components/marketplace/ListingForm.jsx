import { useState } from 'react';
import { ArrowLeft, ImagePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_TYPES, localDateToIso, toDateInputValue, todayDateInputValue } from '../../utils/marketplace';

const initialValues = {
  title: '',
  description: '',
  category: 'TEXTBOOKS',
  condition: 'GOOD',
  type: 'SELL',
  price: '',
  imageUrl: '',
  availableUntil: '',
  status: 'ACTIVE',
};

function SelectField({ id, label, name, value, options, onChange, error }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        className={`text-input form-select${error ? ' text-input-error' : ''}`}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option value={optionValue} key={optionValue}>{optionLabel}</option>
        ))}
      </select>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function ListingForm({
  listing,
  onSubmit,
  submitting,
  serverError,
  fieldErrors,
  onFieldChange,
}) {
  const [values, setValues] = useState(() => ({
    ...initialValues,
    ...listing,
    price: listing?.price ?? '',
    imageUrl: listing?.imageUrl || '',
    availableUntil: toDateInputValue(listing?.availableUntil),
  }));
  const [localErrors, setLocalErrors] = useState({});
  const errors = { ...fieldErrors, ...localErrors };
  const borrow = values.type === 'BORROW';
  const free = values.type === 'BORROW' || values.type === 'DONATE';

  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === 'type' && (value === 'BORROW' || value === 'DONATE') ? { price: '0' } : {}),
      ...(name === 'type' && value !== 'BORROW' ? { availableUntil: '' } : {}),
    }));
    setLocalErrors((current) => ({ ...current, [name]: '' }));
    onFieldChange(name);
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (values.title.trim().length < 3 || values.title.trim().length > 100) {
      nextErrors.title = 'Title must be between 3 and 100 characters.';
    }
    if (values.description.trim().length < 10 || values.description.trim().length > 1000) {
      nextErrors.description = 'Description must be between 10 and 1000 characters.';
    }
    const price = Number(values.price);
    if (!Number.isFinite(price) || price < 0 || (values.type === 'SELL' && price <= 0) || (free && price !== 0)) {
      nextErrors.price = free ? 'Borrow and donation listings must be free.' : 'Enter a price greater than zero.';
    }
    if (values.imageUrl) {
      try {
        const url = new URL(values.imageUrl);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid protocol');
      } catch {
        nextErrors.imageUrl = 'Enter a valid HTTP or HTTPS image URL.';
      }
    }
    if (borrow && values.availableUntil) {
      const availability = new Date(`${values.availableUntil}T00:00:00.000Z`);
      if (!Number.isFinite(availability.getTime()) || availability <= new Date()) {
        nextErrors.availableUntil = 'Availability date must be in the future.';
      }
    }
    setLocalErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      condition: values.condition,
      type: values.type,
      price,
      imageUrl: values.imageUrl.trim(),
      availableUntil: borrow && values.availableUntil ? localDateToIso(values.availableUntil) : null,
      ...(listing ? { status: values.status } : {}),
    });
  };

  return (
    <form className="listing-form" onSubmit={submit} noValidate>
      {serverError && <p className="form-error" role="alert">{serverError}</p>}
      <div className="listing-form-grid">
        <Input
          id="listing-title"
          label="Item title"
          name="title"
          required
          maxLength={100}
          value={values.title}
          onChange={change}
          placeholder="e.g. Graphing calculator"
          error={errors.title}
        />
        <SelectField id="listing-category" label="Category" name="category" value={values.category} options={LISTING_CATEGORIES} onChange={change} error={errors.category} />
        <SelectField id="listing-condition" label="Condition" name="condition" value={values.condition} options={LISTING_CONDITIONS} onChange={change} error={errors.condition} />
        <SelectField id="listing-type" label="How are you sharing it?" name="type" value={values.type} options={LISTING_TYPES} onChange={change} error={errors.type} />
        <Input
          id="listing-price"
          label={free ? 'Price' : 'Price (INR)'}
          name="price"
          type="number"
          min="0"
          step="0.01"
          required
          value={free ? '0' : values.price}
          onChange={change}
          disabled={free}
          hint={free ? 'Borrowing and donations are always free.' : 'Enter a price in Indian rupees.'}
          error={errors.price}
        />
        {listing && (
          <SelectField
            id="listing-status"
            label="Availability"
            name="status"
            value={values.status}
            options={[['ACTIVE', 'Available'], ['UNAVAILABLE', 'Unavailable']]}
            onChange={change}
            error={errors.status}
          />
        )}
        {borrow && (
          <Input
            id="listing-available-until"
            label="Available to borrow until (optional)"
            name="availableUntil"
            type="date"
            min={todayDateInputValue()}
            value={values.availableUntil}
            onChange={change}
            error={errors.availableUntil}
          />
        )}
        <div className="listing-form-wide">
          <label className="field-label" htmlFor="listing-description">Description</label>
          <textarea
            id="listing-description"
            className={`text-input listing-textarea${errors.description ? ' text-input-error' : ''}`}
            name="description"
            rows="5"
            maxLength="1000"
            required
            value={values.description}
            onChange={change}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'listing-description-error' : 'listing-description-hint'}
            placeholder="Share useful details about the item, pickup, or how it can be used."
          />
          {errors.description
            ? <p className="field-error" id="listing-description-error">{errors.description}</p>
            : <p className="field-hint" id="listing-description-hint">{values.description.length}/1000 characters · 10 minimum</p>}
        </div>
        <div className="listing-form-wide">
          <Input
            id="listing-image-url"
            label="Image URL (optional)"
            name="imageUrl"
            type="url"
            value={values.imageUrl}
            onChange={change}
            placeholder="https://example.com/your-item.jpg"
            hint="Paste an image link. CampusLoop does not upload image files."
            error={errors.imageUrl}
          />
          {values.imageUrl && !errors.imageUrl && (
            <div className="image-preview">
              <img src={values.imageUrl} alt="Preview of your listing" onError={(event) => { event.currentTarget.hidden = true; }} onLoad={(event) => { event.currentTarget.hidden = false; }} />
              <span><ImagePlus size={15} aria-hidden="true" /> Image preview</span>
            </div>
          )}
        </div>
      </div>
      <div className="listing-form-actions">
        <Link className="button button-secondary" to={listing ? `/listings/${listing.id}` : '/marketplace'}>
          <ArrowLeft size={16} aria-hidden="true" /> Cancel
        </Link>
        <Button type="submit" loading={submitting}>{listing ? 'Save changes' : 'Publish listing'}</Button>
      </div>
    </form>
  );
}
