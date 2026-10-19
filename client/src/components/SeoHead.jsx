import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const homeTitle = 'Kryptostorage | Encrypted Media Storage and Sharing';
const homeDescription = 'Securely upload, encrypt, store, and share private audio, image, and video files with registered recipients.';

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function SeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isHome = pathname === '/';
    const title = isHome ? homeTitle : 'Kryptostorage';
    const description = isHome
      ? homeDescription
      : 'Secure encrypted media storage and sharing for private audio, image, and video files.';
    const robots = isHome ? 'index, follow' : 'noindex, nofollow';
    const siteUrl = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, '');
    const canonicalUrl = isHome && siteUrl ? `${siteUrl}/` : '';
    const logoUrl = import.meta.env.VITE_LOGO_URL?.trim();
    const socialImage = logoUrl
      ? new URL(logoUrl, siteUrl || window.location.origin).href
      : '';

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', robots);
    setMeta('name', 'googlebot', robots);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', socialImage);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', socialImage);

    document.head.querySelector('link[rel="canonical"]')?.remove();
    document.head.querySelector('link[rel="icon"][data-brand-icon]')?.remove();
    if (canonicalUrl) {
      const canonical = document.createElement('link');
      canonical.rel = 'canonical';
      canonical.href = canonicalUrl;
      document.head.appendChild(canonical);
    }
    if (logoUrl) {
      const icon = document.createElement('link');
      icon.rel = 'icon';
      icon.href = logoUrl;
      icon.dataset.brandIcon = 'true';
      document.head.appendChild(icon);
    }
  }, [pathname]);

  return null;
}
