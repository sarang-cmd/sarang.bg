import { useEffect, useRef } from 'react';
import Icon from './Icons.jsx';
import { asset, creditLine, imageAlt, useCopy } from './util.js';

function FileRow({ label, url, copied, copy, id }) {
  return (
    <div className="file-row">
      <div className="file-row-label"><span>{label}</span><code title={url}>{url.replace('https://raw.githubusercontent.com/', '')}</code></div>
      <button type="button" className="icon-button" onClick={() => copy(url, id)} aria-label={`Copy ${label} URL`}><Icon name={copied === id ? 'check' : 'copy'} size={15} /></button>
    </div>
  );
}

export default function Lightbox({ image, index, total, variant, setVariant, onClose, onPrev, onNext, onGeneral }) {
  const [copied, copy] = useCopy();
  const dialog = useRef(null);
  const hasOriginal = Boolean(image.original);
  const current = variant === 'original' && hasOriginal ? 'original' : 'altered';
  const flip = () => hasOriginal && setVariant(current === 'altered' ? 'original' : 'altered');

  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      const node = dialog.current;
      if (event.key === 'Tab' && node) {
        const focusable = [...node.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        return;
      }
      if (event.target.closest?.('button, a, input, textarea, select') && (event.key === ' ' || event.key === 'Enter')) return;
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') onPrev();
      else if (event.key === 'ArrowRight') onNext();
      else if (event.key === ' ' || event.key.toLowerCase() === 'f') { event.preventDefault(); flip(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, hasOriginal, onClose, onPrev, onNext]);

  const c = image.credit;
  const currentAsset = image[current];

  return (
    <div className="lightbox-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${image.title} details`} tabIndex={-1} ref={dialog}>
        <div className="lightbox-stage">
          <div className="lightbox-stage-top"><span className="mono">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span><button type="button" className="icon-button lightbox-close" onClick={onClose} aria-label="Close details"><Icon name="close" size={20} /></button></div>
          <button type="button" className="image-frame lightbox-frame" onClick={flip} disabled={!hasOriginal} aria-label={hasOriginal ? `Showing ${current}. Click to show ${current === 'altered' ? 'original' : 'altered'}.` : imageAlt(image, 'altered')}>
            {hasOriginal && <img className={`frame-layer frame-contain ${current === 'original' ? 'is-visible' : ''}`} src={asset(image.original.path)} alt={imageAlt(image, 'original')} />}
            <img className={`frame-layer ${current === 'altered' ? 'is-visible' : ''}`} src={asset(image.altered.path)} alt={imageAlt(image, 'altered')} />
            {hasOriginal && <span className="frame-bottom-overlay"><span>{current === 'altered' ? 'Altered / 16:9' : 'Original / unmodified'}</span><span className="frame-flip-label"><Icon name="spark" size={14} /> Click to compare</span></span>}
          </button>
          <div className="lightbox-controls"><div className="segmented" role="group" aria-label="Image version"><button type="button" aria-pressed={current === 'altered'} onClick={() => setVariant('altered')}>Altered</button><button type="button" aria-pressed={current === 'original'} onClick={() => setVariant('original')} disabled={!hasOriginal}>Original</button></div><span className="control-hint">{hasOriginal ? 'Space / F to flip' : 'No original added'}</span><span className="control-spacer" /><button type="button" className="icon-text-button" onClick={onPrev}><Icon name="arrowLeft" size={16} /> <span>Previous</span></button><button type="button" className="icon-text-button" onClick={onNext}><span>Next</span> <Icon name="arrowRight" size={16} /></button></div>
        </div>

        <aside className="lightbox-side">
          <div className="lightbox-title"><span className="eyebrow">{image.category} / {image.editLabel}</span><h2>{image.title}</h2><p>{image.subject}</p></div>

          <section className="detail-section"><h3>Source & credit</h3><p className={`detail-credit ${c.status}`}>{creditLine(c)}</p>{c.uploader && <p className="detail-small">Uploaded to Unsplash by {c.uploader}.</p>}{c.catalogId && <p className="detail-small mono">{c.catalogId}</p>}{c.status === 'unknown' && <p className="detail-warning">This source needs confirmation. The direct image file is linked below; no contributor is guessed.</p>}{c.note && <p className="detail-small">{c.note}</p>}<div className="source-links">{(c.sources || []).map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} <Icon name="arrowUpRight" size={13} /></a>)}</div></section>

          <section className="detail-section"><div className="detail-heading-row"><h3>{image.prompts.length > 1 ? 'Prompts, in order' : 'Prompt'}</h3><span className="eyebrow">ChatGPT image</span></div>{image.prompts.length ? <ol className="prompt-list">{image.prompts.map((prompt, number) => <li key={`${image.id}-prompt-${number}`}><span>{prompt}</span><button type="button" className="text-button" onClick={() => copy(prompt, `prompt-${number}`)}>{copied === `prompt-${number}` ? 'Copied' : 'Copy'} <Icon name={copied === `prompt-${number}` ? 'check' : 'copy'} size={13} /></button></li>)}</ol> : <p className="detail-small">No image-specific prompt was included in the supplied transcript excerpt.</p>}{image.promptNote && <p className="detail-small">{image.promptNote}</p>}<button type="button" className="text-button general-link" onClick={onGeneral}>Use the general prompt on any picture <Icon name="arrowUpRight" size={14} /></button></section>

          <section className="detail-section"><h3>Files & downloads</h3><FileRow label="Altered" url={image.altered.raw} copied={copied} copy={copy} id="altered-file" />{hasOriginal && <FileRow label="Original" url={image.original.raw} copied={copied} copy={copy} id="original-file" />}<a className="button button-small button-outline download-button" href={asset(currentAsset.path)} download><Icon name="download" size={15} /> Download {current === 'altered' ? 'altered' : 'original'} image</a></section>
        </aside>
      </div>
    </div>
  );
}
