import { useEffect, useMemo, useState } from 'react';
import data from './data/images.generated.json';
import Lightbox from './Lightbox.jsx';
import Icon from './Icons.jsx';
import SelectionPanel from './SelectionPanel.jsx';
import PromptWizard from './PromptWizard.jsx';
import CreditsPage from './CreditsPage.jsx';
import CustomScrollbar from './CustomScrollbar.jsx';
import LoginPage from './LoginPage.jsx';
import { asset, creditLine, imageAlt, useCopy, useHashId, useSmoothScroll } from './util.js';
import generalPrompt from '../prompts/general-wallpaper-prompt.md?raw';
import basicPrompt from '../prompts/basic-outpaint-prompt.md?raw';
import { fetchPublishedImages, fetchSiteSettings } from './publicNeon.js';

const { images: staticImages, repoUrl } = data;

function CopyButton({ text, id, copied, copy, label = 'Copy', className = 'button button-small' }) {
  return <button type="button" className={className} onClick={() => copy(text, id)}><Icon name={copied === id ? 'check' : 'copy'} size={15} />{copied === id ? 'Copied' : label}</button>;
}

function Hero({ image, images, onOpen, siteSettings }) {
  const [side, setSide] = useState('altered');
  const hasOriginal = Boolean(image.original);
  const current = side === 'original' && hasOriginal ? 'original' : 'altered';
  useEffect(() => setSide('altered'), [image.id]);
  const flip = () => hasOriginal && setSide(current === 'altered' ? 'original' : 'altered');

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow"><span className="eyebrow-dot" /> The wallpaper archive / 001</p>
        <h1 id="hero-title">Room for<br /><em>the cosmos.</em></h1>
        <p className="hero-lede">{siteSettings.description || 'A collection of space photographs and digital artworks, given a little more sky. Explore the original frames and their expanded widescreen counterparts.'}</p>
        <div className="hero-actions"><a className="button button-primary" href="#gallery">Explore the collection <Icon name="arrowDown" size={16} /></a><a className="button button-text" href="#prompt">Make your own <Icon name="arrowUpRight" size={16} /></a></div>
        <div className="hero-stats" aria-label="Collection statistics"><div><strong>{images.length}</strong><span>images</span></div><div><strong>{images.filter((item) => !item.identical).length}</strong><span>expanded</span></div><div><strong>{images.filter((item) => item.original).length}</strong><span>originals included</span></div></div>
      </div>
      <div className="hero-visual">
        <div className="hero-visual-top"><span>Featured frame</span><span className="mono">01 / {String(images.length).padStart(2, '0')}</span></div>
        <button type="button" className="image-frame hero-frame" onClick={flip} aria-label={`${image.title}. Showing ${current}. Click to compare.`}>
          {hasOriginal && <img className={`frame-layer frame-contain ${current === 'original' ? 'is-visible' : ''}`} src={asset(image.original.path)} alt={imageAlt(image, 'original')} />}
          <img className={`frame-layer ${current === 'altered' ? 'is-visible' : ''}`} src={asset(image.altered.path)} alt={imageAlt(image, 'altered')} />
          <span className="frame-bottom-overlay"><span>{current === 'altered' ? 'Altered / 16:9' : 'Original / unmodified'}</span><span className="frame-flip-label"><Icon name="spark" size={14} /> Click to compare</span></span>
        </button>
        <div className="hero-caption"><div><span className="eyebrow">{image.category}</span><h2>{image.shortTitle || image.title}</h2></div><button type="button" className="button button-small button-outline" onClick={() => onOpen(image.id)}>Details <Icon name="arrowUpRight" size={15} /></button></div>
      </div>
    </section>
  );
}

function Tile({ image, mode, index, onOpen, selected, onToggleSelect }) {
  const [flipped, setFlipped] = useState(false);
  const hasOriginal = Boolean(image.original);
  const base = mode === 'original' && hasOriginal ? 'original' : 'altered';
  const shown = flipped && hasOriginal ? (base === 'altered' ? 'original' : 'altered') : base;
  useEffect(() => setFlipped(false), [mode, image.id]);

  return (
    <li className={`tile ${selected ? 'is-selected' : ''}`} id={`tile-${image.id}`}>
      <div className="tile-media">
        <button type="button" className="tile-open" onClick={() => onOpen(image.id)} aria-label={`Open details for ${image.title}`}><span className="tile-frame"><img className={shown === 'original' ? 'frame-contain' : ''} src={asset(image[shown].thumb)} alt={imageAlt(image, shown)} loading="lazy" /></span></button>
        <span className="tile-number mono">{String(index + 1).padStart(2, '0')}</span>
        <button type="button" className={`tile-select ${selected ? 'is-selected' : ''}`} onClick={() => onToggleSelect(image.id)} aria-pressed={selected} aria-label={`${selected ? 'Remove' : 'Add'} ${image.title} ${selected ? 'from' : 'to'} selection`}><Icon name={selected ? 'check' : 'plus'} size={15} /></button>
        {hasOriginal && <button type="button" className="tile-flip" onClick={() => setFlipped((value) => !value)} aria-label={`Show ${shown === 'altered' ? 'original' : 'altered'} version of ${image.title}`}><Icon name="spark" size={13} /> {shown === 'altered' ? 'Compare' : 'Altered'}</button>}
      </div>
      <div className="tile-info"><div className="tile-heading"><span className="eyebrow">{image.category}</span><span className={`status-dot ${image.credit.status}`} title={image.credit.status === 'found' ? 'Source page verified' : 'Source needs confirmation'} /></div><h3>{image.shortTitle || image.title}</h3><p className="tile-credit">{creditLine(image.credit)}</p><div className="tile-meta"><span className={`edit-label ${image.identical ? 'is-copy' : ''}`}>{image.editLabel}</span><button type="button" className="text-button" onClick={() => onOpen(image.id)}>Prompt & details <Icon name="arrowUpRight" size={14} /></button></div></div>
    </li>
  );
}

function UrlList({ title, description, text, file, id, copied, copy }) {
  return <article className="url-card"><div className="url-card-head"><div><span className="eyebrow">Plain text / {text.split('\n').filter(Boolean).length} URLs</span><h3>{title}</h3></div><Icon name="link" size={22} /></div><p>{description}</p><pre tabIndex={0}>{text}</pre><div className="url-card-actions"><CopyButton text={text} id={id} copied={copied} copy={copy} label="Copy all" /><a className="button button-small button-outline" href={asset(file)} download><Icon name="download" size={15} /> Download .txt</a></div></article>;
}

export default function App() {
  useSmoothScroll();
  const [images, setImages] = useState(staticImages);
  const [siteSettings, setSiteSettings] = useState({});
  const [mode, setMode] = useState('altered');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [hashId, openHash, closeHash] = useHashId();
  const [variant, setVariant] = useState('altered');
  const [copied, copy] = useCopy();
  const categoryOptions = useMemo(() => ['All', ...new Set(images.map((image) => image.category))], [images]);
  useEffect(() => {
    let active = true;
    Promise.all([fetchPublishedImages(), fetchSiteSettings()]).then(([remoteImages, remoteSettings]) => {
      if (!active) return;
      if (remoteImages.length) setImages(remoteImages);
      if (remoteSettings) setSiteSettings(remoteSettings);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (siteSettings.defaultMode) setMode(siteSettings.defaultMode);
    document.documentElement.dataset.theme = siteSettings.theme || 'dark';
    document.title = `${siteSettings.title || 'sarang.bg'} - room for the cosmos`;
  }, [siteSettings]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return images.filter((image) => {
      if (mode === 'original' && !image.original) return false;
      if (category !== 'All' && image.category !== category) return false;
      if (!needle) return true;
      return [image.title, image.shortTitle, image.subject, image.category, image.credit.author, image.credit.org].filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
  }, [images, mode, category, query]);
  const selectedImages = useMemo(() => images.filter((image) => selectedIds.has(image.id)), [images, selectedIds]);
  const isCredits = hashId === 'credits';
  const isLogin = hashId === 'login';
  const openIndex = images.findIndex((image) => image.id === hashId);
  const open = !isCredits && !isLogin && openIndex >= 0 ? images[openIndex] : null;
  useEffect(() => setVariant('altered'), [hashId]);

  const alteredUrls = images.map((image) => image.altered.raw).join('\n');
  const originalUrls = images.filter((image) => image.original).map((image) => image.original.raw).join('\n');
  const step = (direction) => openHash(images[(openIndex + direction + images.length) % images.length].id);
  const goGeneral = () => {
    closeHash();
    setTimeout(() => document.getElementById('prompt')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };
  const toggleSelected = (id) => setSelectedIds((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const selectVisible = () => setSelectedIds((current) => { const next = new Set(current); list.forEach((image) => next.add(image.id)); return next; });
  const clearSelection = () => setSelectedIds(new Set());

  return (
    <>
      <nav className="site-nav" aria-label="Main navigation"><a className="brand" href="#top" aria-label="sarang.bg home"><span className="brand-mark" />{siteSettings.title || 'sarang.bg'}</a><div className="nav-links"><a href="#gallery">Gallery</a><a href="#links">URL lists</a><a href="#prompt">Prompt</a><a href="#credits">Credits</a><a href="#login">Login</a></div><a className="nav-repo" href={repoUrl} target="_blank" rel="noreferrer">GitHub <Icon name="arrowUpRight" size={15} /></a></nav>
      <CustomScrollbar />
      <div id="top" />
      {!isCredits && !isLogin && <>
        <Hero image={images.find((image) => image.id === siteSettings.heroImage) || images[0]} images={images} onOpen={openHash} siteSettings={siteSettings} />
        <main>
          <section className="gallery section" id="gallery" aria-labelledby="gallery-title">
            <div className="section-heading"><div><p className="eyebrow">01 / The collection</p><h2 id="gallery-title">Find your next<br /><em>background.</em></h2></div><p className="section-note">Click any frame for the full picture.<br />Every source and prompt lives in the details.</p></div>
            <div className="filter-bar"><div className="segmented" role="group" aria-label="Choose image version"><button type="button" aria-pressed={mode === 'altered'} onClick={() => setMode('altered')}>Altered only</button><button type="button" aria-pressed={mode === 'original'} onClick={() => setMode('original')}>Originals only</button><button type="button" aria-pressed={mode === 'all'} onClick={() => setMode('all')}>All images</button></div><label className="search-box"><Icon name="search" size={17} /><span className="sr-only">Search images</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the archive" type="search" />{query && <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search"><Icon name="close" size={14} /></button>}</label></div>
            <div className="filter-subbar"><div className="category-filters" role="group" aria-label="Filter by category">{categoryOptions.map((item) => <button type="button" key={item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div><span className="result-count mono">{list.length} / {images.length} frames</span></div>
            <SelectionPanel selectedImages={selectedImages} visibleImages={list} onSelectVisible={selectVisible} onClear={clearSelection} />
            {list.length ? <ul className="gallery-grid">{list.map((image) => <Tile key={image.id} image={image} mode={mode} index={images.indexOf(image)} onOpen={openHash} selected={selectedIds.has(image.id)} onToggleSelect={toggleSelected} />)}</ul> : <div className="empty-results"><Icon name="search" size={28} /><h3>No frames found</h3><p>Try a different search or category.</p><button type="button" className="button button-small button-outline" onClick={() => { setQuery(''); setCategory('All'); }}>Reset filters</button></div>}
          </section>
          <section className="links-section section" id="links" aria-labelledby="links-title"><div className="section-heading compact"><div><p className="eyebrow">02 / Take them with you</p><h2 id="links-title">Your background,<br /><em>your rules.</em></h2></div><p className="section-note">One URL per line. No account, no API key.<br />Hosted directly from this repository.</p></div><div className="url-grid"><UrlList title="Altered wallpapers" description="The widescreen collection, ready for Bonjourr or another URL-based background manager." text={alteredUrls} file="links/altered.txt" id="altered-urls" copied={copied} copy={copy} /><UrlList title="Original images" description="The unmodified source files, for when you want the frame exactly as it started." text={originalUrls} file="links/originals.txt" id="original-urls" copied={copied} copy={copy} /></div></section>
          <section className="prompt-section section" id="prompt" aria-labelledby="prompt-title"><div className="prompt-intro"><p className="eyebrow">03 / The recipe</p><h2 id="prompt-title">Make room<br /><em>for your own.</em></h2><p>Start with the disclosure, answer two quick questions, or browse the prompt library directly. The right starting point depends on where your image is going.</p><a className="text-button" href={`${repoUrl}/blob/main/PROMPTS.md`} target="_blank" rel="noreferrer">Read all image-specific prompts <Icon name="arrowUpRight" size={14} /></a><a className="text-button" href="https://github.com/sarang-cmd/BG-creator" target="_blank" rel="noreferrer">Build your own gallery with BG-creator <Icon name="arrowUpRight" size={14} /></a></div><PromptWizard generalPrompt={generalPrompt} basicPrompt={basicPrompt} /></section>
        </main>
      </>}
      {isCredits && <CreditsPage images={images} repoUrl={repoUrl} />}
      {isLogin && <LoginPage />}
      <footer className="site-footer"><div><a className="brand" href="#top"><span className="brand-mark" />{siteSettings.title || 'sarang.bg'}</a><p>Original images retain their source rights. Altered versions were made in an image editor. NASA does not endorse this project.</p></div><div className="footer-links"><a href="#credits">Credits <Icon name="arrowUpRight" size={14} /></a><a href={repoUrl} target="_blank" rel="noreferrer">Repository <Icon name="arrowUpRight" size={14} /></a></div></footer>
      {open && <Lightbox image={open} index={openIndex} total={images.length} variant={variant} setVariant={setVariant} onClose={closeHash} onPrev={() => step(-1)} onNext={() => step(1)} onGeneral={goGeneral} />}
    </>
  );
}
