import { useState } from 'react';
import Icon from './Icons.jsx';
import { createSelectionZip, downloadText, saveBlob, selectedAsset } from './downloads.js';
import { useCopy } from './util.js';

export default function SelectionPanel({ selectedImages, visibleImages, onSelectVisible, onClear }) {
  const [version, setVersion] = useState('altered');
  const [format, setFormat] = useState('source');
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState('');
  const [copied, copy] = useCopy();
  const selected = selectedImages.length;
  const links = selectedImages.map((image) => selectedAsset(image, version).raw).join('\n');

  const makeZip = async (requestedFormat) => {
    if (!selected || busy) return;
    setBusy(true);
    setMessage('');
    setProgress(null);
    try {
      const result = await createSelectionZip({ images: selectedImages, version, format: requestedFormat, quality, onProgress: setProgress });
      if (!result.count) throw new Error('None of the selected images could be packaged. Try the source ZIP or another browser.');
      saveBlob(result.blob, `sarang-bg-${version}-${requestedFormat === 'source' ? 'source' : requestedFormat}.zip`);
      setMessage(result.errors.length ? `Downloaded ${result.count} images. ${result.errors.length} could not be converted; notes are inside the ZIP.` : `Downloaded ${result.count} ${requestedFormat === 'source' ? 'source' : requestedFormat.toUpperCase()} images.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  if (!selected) {
    return (
      <div className="selection-bar"><div className="selection-bar-copy"><Icon name="grid" size={18} /><span>Select images to download a ZIP, convert formats, or copy only the links you need.</span></div><button type="button" className="button button-small button-outline" onClick={onSelectVisible}>Select {visibleImages.length} visible</button></div>
    );
  }

  return (
    <section className="selection-panel" aria-label="Selected image downloads">
      <div className="selection-panel-head"><div><span className="eyebrow">Your selection</span><h3>{selected} {selected === 1 ? 'image' : 'images'} selected</h3></div><div className="selection-head-actions"><button type="button" className="text-button" onClick={onSelectVisible}>Select {visibleImages.length} visible</button><button type="button" className="text-button" onClick={onClear}>Clear <Icon name="close" size={13} /></button></div></div>
      <div className="selection-controls">
        <label className="select-field"><span>Version</span><select value={version} onChange={(event) => setVersion(event.target.value)}><option value="altered">Altered</option><option value="original">Original</option></select></label>
        <label className="select-field"><span>Convert to</span><select value={format} onChange={(event) => setFormat(event.target.value)}><option value="source">Source format</option><option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select></label>
        {format !== 'source' && <label className="quality-field"><span>Quality <strong>{Math.round(quality * 100)}%</strong></span><input type="range" min="0.5" max="1" step="0.01" value={quality} onChange={(event) => setQuality(Number(event.target.value))} /></label>}
        <div className="selection-actions"><button type="button" className="button button-small button-outline" onClick={() => copy(links, 'selected-links')}><Icon name={copied === 'selected-links' ? 'check' : 'copy'} size={15} />{copied === 'selected-links' ? 'Copied links' : 'Copy links'}</button><button type="button" className="button button-small button-outline" onClick={() => downloadText(`${links}\n`, `sarang-bg-${version}-links.txt`)}><Icon name="link" size={15} />Links .txt</button><button type="button" className="button button-small button-primary" disabled={busy} onClick={() => makeZip('source')}><Icon name="download" size={15} />Source ZIP</button><button type="button" className="button button-small button-primary" disabled={busy || format === 'source'} onClick={() => makeZip(format)}><Icon name="download" size={15} />{format === 'source' ? 'Choose a format' : `${format.toUpperCase()} ZIP`}</button></div>
      </div>
      <p className="selection-note">Source ZIP keeps the original files. Conversion is local to your browser; no images are uploaded.</p>
      {busy && <div className="download-progress" role="status"><div className="progress-track"><span style={{ width: `${progress?.percent ?? (progress ? ((progress.index / Math.max(progress.total, 1)) * 100) : 0)}%` }} /></div><span>{progress?.phase || 'Working'} {progress?.label && `· ${progress.label}`}</span></div>}
      {message && <p className="selection-message" role="status">{message}</p>}
    </section>
  );
}
