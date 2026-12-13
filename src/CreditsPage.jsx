import { useMemo, useState } from 'react';
import Icon from './Icons.jsx';
import { creditLine } from './util.js';

export default function CreditsPage({ images, repoUrl }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return images.filter((image) => {
      if (status !== 'all' && image.credit.status !== status) return false;
      if (!needle) return true;
      return [image.title, image.category, image.credit.author, image.credit.org, image.credit.uploader, image.originalFilename].filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
  }, [images, query, status]);
  const found = images.filter((image) => image.credit.status === 'found').length;

  return (
    <main className="credits-page section" id="credits" aria-labelledby="credits-title">
      <div className="section-heading"><div><p className="eyebrow">The archive / provenance</p><h2 id="credits-title">Credit where<br /><em>it’s due.</em></h2></div><p className="section-note">Every original has a source, a creator where known, and a rights note. Unknowns stay marked as unknown.</p></div>
      <div className="credits-disclosure"><Icon name="info" size={20} /><p>NASA media is generally not protected by copyright, but NASA does not endorse this project. Unsplash and Unsplash+ items have their own terms. These notes are attribution information, not legal advice; follow the linked source and license before reusing an image.</p></div>
      <div className="credits-summary"><span><strong>{images.length}</strong> originals documented</span><span><strong>{found}</strong> source pages verified</span><span><strong>{images.length - found}</strong> need confirmation</span><a className="text-button" href={`${repoUrl}/blob/main/CREDITS.md`} target="_blank" rel="noreferrer">Open CREDITS.md <Icon name="arrowUpRight" size={14} /></a></div>
      <div className="credits-filters"><div className="segmented" role="group" aria-label="Filter credit status"><button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>All credits</button><button type="button" aria-pressed={status === 'found'} onClick={() => setStatus('found')}>Verified</button><button type="button" aria-pressed={status === 'unknown'} onClick={() => setStatus('unknown')}>Needs confirmation</button></div><label className="search-box"><Icon name="search" size={17} /><span className="sr-only">Search credits</span><input type="search" placeholder="Search credits" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      <div className="credits-list">{filtered.map((image, index) => { const credit = image.credit; return <article className="credit-card" key={image.id}><div className="credit-card-index mono">{String(images.indexOf(image) + 1).padStart(2, '0')}</div><div className="credit-card-main"><div className="credit-card-heading"><div><span className="eyebrow">{image.category}</span><h3>{image.title}</h3></div><span className={`credit-status ${credit.status}`}>{credit.status === 'found' ? 'Source found' : 'Needs confirmation'}</span></div><p className="credit-line">{creditLine(credit)}</p>{credit.uploader && <p className="credit-detail">Unsplash uploader: {credit.uploader}</p>}{credit.catalogId && <p className="credit-detail mono">{credit.catalogId}</p>}{credit.license && <p className="credit-license">{credit.license}</p>}{credit.note && <p className="credit-detail">{credit.note}</p>}<div className="credit-source-links">{(credit.sources || []).map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} <Icon name="arrowUpRight" size={13} /></a>)}</div><div className="credit-file-links"><a href={image.altered.raw} target="_blank" rel="noreferrer">Altered file <Icon name="arrowUpRight" size={12} /></a>{image.original && <a href={image.original.raw} target="_blank" rel="noreferrer">Original file <Icon name="arrowUpRight" size={12} /></a>}<span className="credit-filename">{image.originalFilename}</span></div></div></article>; })}</div>
      {!filtered.length && <div className="empty-results"><Icon name="search" size={26} /><h3>No credits found</h3><p>Try another search or status filter.</p></div>}
      <a className="button button-outline credits-back" href="#gallery"><Icon name="arrowLeft" size={15} /> Back to the gallery</a>
    </main>
  );
}
