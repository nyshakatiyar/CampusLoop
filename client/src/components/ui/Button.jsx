import { forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'button-primary',
  secondary: 'button-secondary',
  quiet: 'button-quiet',
};

const Button = forwardRef(function Button({
  children,
  variant = 'primary',
  loading = false,
  className = '',
  ...props
}, ref) {
  return (
    <button
      ref={ref}
      className={`button ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="button-spinner" size={17} />}
      {children}
    </button>
  );
});

export default Button;
