import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const logoUrl = import.meta.env.VITE_LOGO_URL?.trim();

export function Brand({ to = '/', icon: Icon = ShieldCheck, className = '', iconClassName = '', textClassName = '' }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const showLogo = logoUrl && !logoFailed;

  return (
    <Link to={to} className={`flex items-center gap-2 ${className}`}>
      {showLogo ? (
        <img
          src={logoUrl}
          alt=""
          aria-hidden="true"
          className={`h-7 w-7 object-contain ${iconClassName}`}
          onError={() => setLogoFailed(true)}
        />
      ) : (
        <Icon className={`h-7 w-7 text-teal-600 ${iconClassName}`} aria-hidden="true" />
      )}
      <span className={textClassName}>Kryptostorage</span>
    </Link>
  );
}
