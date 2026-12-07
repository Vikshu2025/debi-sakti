import { useState } from 'react';
import { Heart } from 'lucide-react';

// Reuse the existing bookmark format; this is not a public or server-backed feed.
export function SavedPlace({ name, href, kind }: { name: string; href: string; kind: string }) {
  const [saved, setSaved] = useState(() => {
    try {
      const records = JSON.parse(localStorage.getItem('debi-saved-items') || '[]');
      return Array.isArray(records) && records.some(record => record?.href === href);
    } catch { return false; }
  });
  const [error, setError] = useState('');
  const toggle = () => {
    try {
      const records = JSON.parse(localStorage.getItem('debi-saved-items') || '[]');
      if (!Array.isArray(records)) throw new Error('Unsupported bookmark format');
      const exists = records.some(record => record?.href === href);
      localStorage.setItem('debi-saved-items', JSON.stringify(exists
        ? records.filter(record => record?.href !== href)
        : [...records, { name, href, kind }]));
      setSaved(!exists);
      setError('');
    } catch {
      setError('Bookmarks could not be updated. Existing stored data has not been replaced.');
    }
  };
  return <div><button className="btn btn-outline" onClick={toggle} aria-label={`${saved ? 'Remove' : 'Save'} ${name} bookmark in this browser`} aria-pressed={saved}><Heart size={14} aria-hidden="true"/>{saved ? 'SAVED IN THIS BROWSER' : 'SAVE TO MY DEBI SAKTI'}</button>
    <p className="data-note">Private browser bookmark only; not synced to an account.</p>
    {error && <p role="alert">{error}</p>}
  </div>;
}
