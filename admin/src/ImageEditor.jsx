import { useState } from 'react';

const slugify = (value) => value.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
const uniqueId = (title, ids) => {
  const base = slugify(title);
  let id = base;
  let number = 2;
  while (ids.has(id)) id = `${base}-${number++}`;
  return id;
};
const readFile = (file) => new Promise((resolve, reject) => {
  if (file.size > 2 * 1024 * 1024) {
    reject(new Error('Choose an image smaller than 2 MB. Larger files can be added by URL.'));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('The image could not be read.'));
  reader.readAsDataURL(file);
});

export default function ImageEditor({ image, existingIds, onSave, onClose, busy }) {
  const [form, setForm] = useState(() => ({
    title: image?.title || '',
    shortTitle: image?.shortTitle || image?.title || '',
    category: image?.category || 'My collection',
    subject: image?.subject || '',
    originalFilename: image?.originalFilename || '',
    alteredFilename: image?.alteredFilename || '',
    creditAuthor: image?.credit?.author || '',
    creditOrg: image?.credit?.org || '',
    creditDate: image?.credit?.date || '',
    creditLicense: image?.credit?.license || '',
    creditStatus: image?.credit?.status || 'unknown',
    sourcesText: (image?.credit?.sources || []).map((source) => source.url).join('\n'),
    promptsText: (image?.prompts || []).join('\n\n---\n\n'),
    promptNote: image?.promptNote || '',
    published: image?.published ?? true,
    originalPath: image?.original?.path || '',
    originalRaw: image?.original?.raw || '',
    originalThumb: image?.original?.thumb || '',
    alteredPath: image?.altered?.path || '',
    alteredRaw: image?.altered?.raw || '',
    alteredThumb: image?.altered?.thumb || '',
  }));
  const [error, setError] = useState('');
  const set = (field, value) => setForm((current) => {
    const next = { ...current, [field]: value };
    if (field === 'alteredPath') {
      if (!next.alteredRaw) next.alteredRaw = value;
      if (!next.alteredThumb) next.alteredThumb = value;
    }
    if (field === 'originalPath') {
      if (!next.originalRaw) next.originalRaw = value;
      if (!next.originalThumb) next.originalThumb = value;
    }
    return next;
  });
  const upload = async (kind, file) => {
    if (!file) return;
    try {
      const dataUrl = await readFile(file);
      set(`${kind}Path`, dataUrl);
      set(`${kind}Raw`, dataUrl);
      set(`${kind}Thumb`, dataUrl);
      set(`${kind}Filename`, file.name);
    } catch (cause) {
      setError(cause.message);
    }
  };
  const submit = (event) => {
    event.preventDefault();
    const id = image?.id || uniqueId(form.title, new Set(existingIds));
    const altered = {
      file: form.alteredFilename || `${id}.jpg`,
      path: form.alteredPath,
      raw: form.alteredRaw || form.alteredPath,
      thumb: form.alteredThumb || form.alteredPath,
    };
    const original = form.originalPath ? {
      file: form.originalFilename || `${id}-original.jpg`,
      path: form.originalPath,
      raw: form.originalRaw || form.originalPath,
      thumb: form.originalThumb || form.originalPath,
    } : null;
    onSave({
      id,
      title: form.title.trim(),
      short_title: form.shortTitle.trim() || form.title.trim(),
      category: form.category.trim() || 'My collection',
      subject: form.subject.trim() || form.title.trim(),
      original_filename: form.originalFilename,
      altered_filename: form.alteredFilename || altered.file,
      credit: {
        status: form.creditStatus,
        author: form.creditAuthor.trim() || 'Add creator or source',
        org: form.creditOrg.trim(),
        date: form.creditDate.trim(),
        license: form.creditLicense.trim() || 'Add the image rights and license information before publishing.',
        sources: form.sourcesText.split(/\r?\n/).map((url) => url.trim()).filter(Boolean).map((url, index) => ({ label: `Source ${index + 1}`, url })),
      },
      prompts: form.promptsText.split(/\n\s*---\s*\n/).map((prompt) => prompt.trim()).filter(Boolean),
      prompt_note: form.promptNote,
      original,
      altered,
      identical: false,
      edit_label: image?.edit_label || 'Your image',
      published: form.published,
    });
  };

  return (
    <div className="editor-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="image-editor" onSubmit={submit}>
        <div className="editor-heading"><div><span className="eyebrow">{image ? 'Edit image' : 'New image'}</span><h2>{image ? image.title : 'Add to the collection'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close editor">×</button></div>
        <div className="editor-grid">
          <label><span>Title *</span><input value={form.title} onChange={(event) => set('title', event.target.value)} required /></label>
          <label><span>Short title</span><input value={form.shortTitle} onChange={(event) => set('shortTitle', event.target.value)} /></label>
          <label><span>Category</span><input value={form.category} onChange={(event) => set('category', event.target.value)} /></label>
          <label><span>Description</span><textarea rows={3} value={form.subject} onChange={(event) => set('subject', event.target.value)} /></label>
          <label><span>Altered image URL or data URL *</span><textarea rows={3} value={form.alteredPath} onChange={(event) => set('alteredPath', event.target.value)} required placeholder="https://… or upload below" /></label>
          <div className="upload-field"><span>Upload altered image (max 2 MB)</span><input type="file" accept="image/*" onChange={(event) => upload('altered', event.target.files[0])} /></div>
          <label><span>Original image URL or data URL (optional)</span><textarea rows={3} value={form.originalPath} onChange={(event) => set('originalPath', event.target.value)} placeholder="Add an original for comparison" /></label>
          <div className="upload-field"><span>Upload original image (max 2 MB)</span><input type="file" accept="image/*" onChange={(event) => upload('original', event.target.files[0])} /></div>
          <label><span>Creator</span><input value={form.creditAuthor} onChange={(event) => set('creditAuthor', event.target.value)} placeholder="Photographer or creator" /></label>
          <label><span>Organization</span><input value={form.creditOrg} onChange={(event) => set('creditOrg', event.target.value)} placeholder="NASA, Unsplash, etc." /></label>
          <label><span>Date</span><input value={form.creditDate} onChange={(event) => set('creditDate', event.target.value)} placeholder="20 July 1969" /></label>
          <label><span>Credit status</span><select value={form.creditStatus} onChange={(event) => set('creditStatus', event.target.value)}><option value="unknown">Needs confirmation</option><option value="found">Source verified</option></select></label>
          <label className="editor-wide"><span>Rights and license</span><textarea rows={2} value={form.creditLicense} onChange={(event) => set('creditLicense', event.target.value)} /></label>
          <label className="editor-wide"><span>Source URLs, one per line</span><textarea rows={3} value={form.sourcesText} onChange={(event) => set('sourcesText', event.target.value)} /></label>
          <label className="editor-wide"><span>Prompts, separated by a line containing only ---</span><textarea rows={7} value={form.promptsText} onChange={(event) => set('promptsText', event.target.value)} /></label>
          <label className="editor-wide"><span>Prompt note</span><textarea rows={2} value={form.promptNote} onChange={(event) => set('promptNote', event.target.value)} /></label>
          <details className="editor-wide"><summary>Asset paths and filenames</summary><div className="editor-grid"><label><span>Altered filename</span><input value={form.alteredFilename} onChange={(event) => set('alteredFilename', event.target.value)} /></label><label><span>Original filename</span><input value={form.originalFilename} onChange={(event) => set('originalFilename', event.target.value)} /></label><label><span>Altered raw URL</span><input value={form.alteredRaw} onChange={(event) => set('alteredRaw', event.target.value)} /></label><label><span>Altered thumbnail URL</span><input value={form.alteredThumb} onChange={(event) => set('alteredThumb', event.target.value)} /></label><label><span>Original raw URL</span><input value={form.originalRaw} onChange={(event) => set('originalRaw', event.target.value)} /></label><label><span>Original thumbnail URL</span><input value={form.originalThumb} onChange={(event) => set('originalThumb', event.target.value)} /></label></div></details>
          <label className="editor-wide check-label"><input type="checkbox" checked={form.published} onChange={(event) => set('published', event.target.checked)} /><span>Publish this image on the public gallery</span></label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="editor-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy || !form.title.trim() || !form.alteredPath.trim()}>{busy ? 'Saving…' : image ? 'Save changes' : 'Add image'}</button></div>
      </form>
    </div>
  );
}
