const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim() || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) errors.password = 'Enter your password.';
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password must be no more than 72 bytes.';
  }
  return errors;
}

export function validateRegistration({ name, email, password, campus }) {
  const errors = {};
  const cleanName = name?.trim() || '';
  const cleanCampus = campus?.trim() || '';
  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }
  if (!email?.trim() || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if ((password || '').length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Password must be no more than 72 bytes.';
  }
  if (cleanCampus.length < 2 || cleanCampus.length > 120) {
    errors.campus = 'Campus must be between 2 and 120 characters.';
  }
  return errors;
}
