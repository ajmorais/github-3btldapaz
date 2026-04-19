export const parseCoordinates = (value = '') => {
    const raw = String(value || '').trim();
    if (!raw) return null;
  
    const normalized = raw.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
    const parts = normalized.split(/[;,/]|\s+/).map(item => item.trim()).filter(Boolean);
  
    if (parts.length < 2) return null;
  
    const lat = Number(parts[0].replace(',', '.'));
    const lng = Number(parts[1].replace(',', '.'));
  
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  
    return { lat, lng };
  };
  
  export const buildGeoHotspotKey = ({ lat, lng } = {}) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
    return `${lat.toFixed(3)},${lng.toFixed(3)}`;
  };
  
  export const ensureLeafletAssets = (() => {
    let promise = null;
  
    return () => {
      if (typeof window === 'undefined') return Promise.resolve(null);
      if (window.L) return Promise.resolve(window.L);
      if (promise) return promise;
  
      promise = new Promise((resolve, reject) => {
        const cssHref = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  
        if (![...document.querySelectorAll('link')].some(link => link.href === cssHref)) {
          const css = document.createElement('link');
          css.rel = 'stylesheet';
          css.href = cssHref;
          document.head.appendChild(css);
        }
  
        const scriptSrc = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        const existingScript = [...document.querySelectorAll('script')].find(script => script.src === scriptSrc);
  
        if (existingScript) {
          existingScript.addEventListener('load', () => resolve(window.L));
          existingScript.addEventListener('error', () => reject(new Error('Falha ao carregar o Leaflet.')));
          return;
        }
  
        const script = document.createElement('script');
        script.src = scriptSrc;
        script.async = true;
        script.onload = () => resolve(window.L);
        script.onerror = () => reject(new Error('Falha ao carregar o Leaflet.'));
        document.body.appendChild(script);
      });
  
      return promise;
    };
  })();