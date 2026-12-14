import { useCallback, useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import Login from './Login.jsx';
import ImageEditor from './ImageEditor.jsx';
import AdminUsers from './AdminUsers.jsx';
import BackupTools from './BackupTools.jsx';
import CustomScrollbar from './CustomScrollbar.jsx';
import { getSession, signOut, listImages, insertImage, updateImage, deleteImage, getSettings, upsertSettings, listActivity, logActivity, createBackup, listAdmins } from './api.js';
import { assetUrl, dataUrlToBlob, saveBlob, useSmoothScroll } from './util.js';

const tabs = [
  ['overview', 'Overview'],
  ['images', 'Images'],
  ['settings', 'Settings'],
  ['activity', 'Activity'],
  ['backups', 'Backups'],
  ['admins', 'Admin users'],
];
const extension = (file) => file?.split('.').pop()?.toLowerCase() || 'jpg';

function Overview({ images, activity, adminCount, onTab }) {
  const published = images.filter((image) => image.published).length;
  return <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">At a glance</span><h2>Collection overview</h2><p>Everything in one place, from first upload to final publish.</p></div></div><div className="stats-grid"><div><strong>{images.length}</strong><span>Total images</span></div><div><strong>{published}</strong><span>Published</span></div><div><strong>{images.length - published}</strong><span>Drafts</span></div><div><strong>{adminCount}</strong><span>Admin users</span></div></div><div className="quick-actions"><button type="button" onClick={() => onTab('images')}>Manage images <span>↗</span></button><button type="button" onClick={() => onTab('settings')}>Edit site settings <span>↗</span></button><button type="button" onClick={() => onTab('backups')}>Create a backup <span>↗</span></button></div><div className="recent-block"><div className="subsection-heading"><h3>Recent activity</h3><button type="button" className="text-button" onClick={() => onTab('activity')}>View all</button></div>{activity.length ? <div className="activity-list">{activity.slice(0, 5).map((item) => <div className="activity-row" key={item.id}><span>{item.action.replaceAll('_', ' ')}</span><time>{new Date(item.created_at).toLocaleString()}</time></div>)}</div> : <p className="muted">No activity yet. Your next change will appear here.</p>}</div></section>;
}

function ImagesPanel({ images, canEdit, onEdit, onTogglePublish, onDelete, onBulk, onNew }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState(() => new Set());
  const categories = ['All', ...new Set(images.map((image) => image.category))];
  const filtered = useMemo(() => images.filter((image) => {
    if (status === 'published' && !image.published) return false;
    if (status === 'draft' && image.published) return false;
    if (category !== 'All' && image.category !== category) return false;
    if (!query.trim()) return true;
    return [image.title, image.short_title, image.category, image.credit?.author].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase());
  }), [images, query, status, category]);
  const toggle = (id) => setSelected((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const selectFiltered = () => setSelected(new Set(filtered.map((image) => image.id)));
  const clear = () => setSelected(new Set());
  useEffect(() => {
    const reset = () => setSelected(new Set());
    window.addEventListener('clear-image-selection', reset);
    return () => window.removeEventListener('clear-image-selection', reset);
  }, []);
  return <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">Content</span><h2>Images</h2><p>Edit metadata, prompts, credits, and publication status.</p></div>{canEdit && <button type="button" className="button button-primary" onClick={onNew}>Add image</button>}</div><div className="table-toolbar"><label className="search-box"><span>Search</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, category, or creator" /></label><label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All</option><option value="published">Published</option><option value="draft">Drafts</option></select></label><label><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div>{selected.size > 0 && <div className="bulk-toolbar"><span>{selected.size} selected</span>{canEdit && <><button type="button" className="text-button" onClick={() => onBulk('publish', selected)}>Publish</button><button type="button" className="text-button" onClick={() => onBulk('unpublish', selected)}>Unpublish</button><button type="button" className="text-button danger" onClick={() => onBulk('delete', selected)}>Delete</button></>}<button type="button" className="text-button" onClick={() => onBulk('export', selected)}>Export</button><button type="button" className="text-button" onClick={clear}>Clear</button></div>}<div className="table-actions"><button type="button" className="text-button" onClick={selectFiltered}>Select filtered</button><span>{filtered.length} images</span></div><div className="image-table">{filtered.map((image) => <article className="image-row" key={image.id}><input type="checkbox" checked={selected.has(image.id)} onChange={() => toggle(image.id)} aria-label={`Select ${image.title}`} /><img className="row-thumb" src={image.altered.thumb || image.altered.path} alt="" /><div className="row-main"><strong>{image.title}</strong><span>{image.category} · {image.credit?.author || 'No creator'}</span><small>{image.id}</small></div><span className={`status-pill ${image.published ? 'published' : 'draft'}`}>{image.published ? 'Published' : 'Draft'}</span>{canEdit && <div className="row-actions"><button type="button" className="text-button" onClick={() => onTogglePublish(image)}>{image.published ? 'Unpublish' : 'Publish'}</button><button type="button" className="text-button" onClick={() => onEdit(image)}>Edit</button><button type="button" className="text-button danger" onClick={() => onDelete(image)}>Delete</button></div>}</article>)}</div>{!filtered.length && <p className="muted">No images match these filters.</p>}</section>;
}

function SettingsPanel({ settings, setSettings, onSave, busy }) {
  return <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">Configuration</span><h2>Site settings</h2><p>Changes are saved to Neon and used by the public gallery.</p></div></div><div className="settings-form"><label><span>Gallery title</span><input value={settings.title || ''} onChange={(event) => setSettings((current) => ({ ...current, title: event.target.value }))} /></label><label><span>Description</span><textarea rows={4} value={settings.description || ''} onChange={(event) => setSettings((current) => ({ ...current, description: event.target.value }))} /></label><label><span>Featured image</span><select value={settings.heroImage || ''} onChange={(event) => setSettings((current) => ({ ...current, heroImage: event.target.value }))}><option value="">First image</option>{settings.imageOptions?.map((image) => <option key={image.id} value={image.id}>{image.title}</option>)}</select></label><label><span>Default gallery view</span><select value={settings.defaultMode || 'altered'} onChange={(event) => setSettings((current) => ({ ...current, defaultMode: event.target.value }))}><option value="altered">Altered only</option><option value="original">Originals only</option><option value="all">All images</option></select></label><label><span>Theme</span><select value={settings.theme || 'dark'} onChange={(event) => setSettings((current) => ({ ...current, theme: event.target.value }))}><option value="dark">Dark</option><option value="light">Light</option></select></label><button type="button" className="button button-primary" disabled={busy} onClick={onSave}>{busy ? 'Saving…' : 'Save and publish settings'}</button></div></section>;
}

function ActivityPanel({ activity }) {
  return <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">Audit trail</span><h2>Activity</h2><p>Recent changes made through the admin dashboard.</p></div></div>{activity.length ? <div className="activity-list">{activity.map((item) => <div className="activity-row" key={item.id}><div><strong>{item.action.replaceAll('_', ' ')}</strong><small>{JSON.stringify(item.details)}</small></div><time>{new Date(item.created_at).toLocaleString()}</time></div>)}</div> : <p className="muted">No activity yet.</p>}</section>;
}

export default function App() {
  useSmoothScroll();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [images, setImages] = useState([]);
  const [settings, setSettings] = useState({});
  const [activity, setActivity] = useState([]);
  const [adminCount, setAdminCount] = useState(0);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const notify = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4500);
  }, []);
  const load = useCallback(async () => {
    const canReadAdmin = profile && ['owner', 'editor'].includes(profile.role);
    const [nextImages, nextSettings, nextActivity, nextAdmins] = await Promise.all([
      listImages(),
      getSettings(),
      canReadAdmin ? listActivity() : Promise.resolve([]),
      profile?.role === 'owner' ? listAdmins() : Promise.resolve([]),
    ]);
    setImages(nextImages || []);
    setSettings(nextSettings?.value || {});
    setActivity(nextActivity || []);
    setAdminCount(nextAdmins.length);
  }, [profile]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await getSession();
        if (!active) return;
        if (current?.user) {
          setSession(current);
          const admins = await listAdmins();
          setProfile(admins.find((admin) => admin.auth_user_id === current.user.id) || { role: 'viewer' });
        }
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);
  useEffect(() => { if (profile) load().catch(notify); }, [profile, load]);

  const afterLogin = async () => {
    const current = await getSession();
    setSession(current);
    const admins = await listAdmins();
    setProfile(admins.find((admin) => admin.auth_user_id === current.user.id) || { role: 'viewer' });
  };
  const logout = async () => {
    await signOut();
    setSession(null);
    setProfile(null);
  };
  const saveImage = async (payload) => {
    setBusy(true);
    try {
      if (images.some((image) => image.id === payload.id && image.id !== editing?.id)) throw new Error(`The ID "${payload.id}" is already in use.`);
      if (editing?.id) await updateImage(editing.id, payload);
      else await insertImage(payload);
      await logActivity(session.user.id, editing?.id ? 'image_updated' : 'image_created', { id: payload.id });
      await load();
      setEditing(null);
      notify(editing?.id ? 'Image updated.' : 'Image added.');
    } catch (cause) {
      notify(cause.message);
    } finally {
      setBusy(false);
    }
  };
  const togglePublish = async (image) => {
    try {
      await updateImage(image.id, { published: !image.published });
      await logActivity(session.user.id, image.published ? 'image_unpublished' : 'image_published', { id: image.id });
      await load();
      notify(image.published ? 'Image moved to drafts.' : 'Image published.');
    } catch (cause) { notify(cause.message); }
  };
  const removeImage = async (image) => {
    if (!window.confirm(`Delete ${image.title}?`)) return;
    try {
      await deleteImage(image.id);
      await logActivity(session.user.id, 'image_deleted', { id: image.id });
      await load();
      notify('Image deleted.');
    } catch (cause) { notify(cause.message); }
  };
  const bulk = async (action, ids) => {
    const selected = images.filter((image) => ids.has(image.id));
    if (action === 'export') {
      await makeBackup(selected, 'selection');
      return;
    }
    try {
      for (const image of selected) {
        if (action === 'delete') await deleteImage(image.id);
        else await updateImage(image.id, { published: action === 'publish' });
        await logActivity(session.user.id, `image_${action}`, { id: image.id });
      }
      await load();
      setSelectedImagesClear();
      notify(`${selected.length} images updated.`);
    } catch (cause) { notify(cause.message); }
  };
  const setSelectedImagesClear = () => {
    const event = new Event('clear-image-selection');
    window.dispatchEvent(event);
  };
  const saveSettings = async () => {
    setBusy(true);
    try {
      await upsertSettings(settings);
      await logActivity(session.user.id, 'settings_published', { title: settings.title });
      await load();
      notify('Settings published.');
    } catch (cause) { notify(cause.message); } finally { setBusy(false); }
  };
  const makeBackup = async (subset, label = 'backup') => {
    setBusy(true);
    try {
      const payload = { images: subset, settings, activity: activity.slice(0, 20), admins: profile.role === 'owner' ? await listAdmins() : [] };
      const zip = new JSZip();
      const warnings = [];
      zip.file('images.json', JSON.stringify(subset, null, 2));
      zip.file('settings.json', JSON.stringify(settings, null, 2));
      zip.file('activity.json', JSON.stringify(payload.activity, null, 2));
      zip.file('admins.json', JSON.stringify(payload.admins, null, 2));
      zip.file('links.txt', subset.map((image) => image.altered.raw).join('\n') + '\n');
      zip.file('README.txt', `sarang.bg ${label}\n\n${subset.length} images.\nRestore replaces entries with matching IDs.\n`);
      for (const image of subset) {
        for (const kind of ['original', 'altered']) {
          const item = image[kind];
          if (!item) continue;
          try {
            if (item.path.startsWith('data:')) {
              zip.file(`assets/${image.id}-${kind}.${extension(item.file)}`, dataUrlToBlob(item.path));
            } else {
              const url = assetUrl(item.path);
              if (!url) continue;
              const response = await fetch(url);
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              zip.file(`assets/${image.id}-${kind}.${extension(item.file)}`, await response.blob());
            }
          } catch (cause) {
            warnings.push(`${image.title} (${kind}): ${cause.message}`);
          }
        }
      }
      if (warnings.length) zip.file('warnings.txt', `${warnings.join('\n')}\n`);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      saveBlob(blob, `sarang-bg-${label}-${new Date().toISOString().slice(0, 10)}.zip`);
      if (profile.role === 'owner') await createBackup({ payload, note: `${subset.length} images`, created_by: session.user.id });
      await logActivity(session.user.id, 'backup_created', { count: subset.length });
      notify('Backup downloaded.');
    } catch (cause) { notify(cause.message); } finally { setBusy(false); }
  };
  const restoreBackup = async (file) => {
    setBusy(true);
    try {
      let restoredImages;
      let restoredSettings = null;
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(await file.text());
        restoredImages = parsed.images || parsed;
        restoredSettings = parsed.settings || null;
      } else {
        const zip = await JSZip.loadAsync(file);
        restoredImages = JSON.parse(await zip.file('images.json').async('string'));
        if (zip.file('settings.json')) restoredSettings = JSON.parse(await zip.file('settings.json').async('string'));
      }
      if (!Array.isArray(restoredImages)) throw new Error('The backup does not contain an images array.');
      for (const image of restoredImages) {
        if (images.some((current) => current.id === image.id)) await updateImage(image.id, image);
        else await insertImage(image);
      }
      if (restoredSettings) await upsertSettings(restoredSettings);
      await logActivity(session.user.id, 'backup_restored', { count: restoredImages.length });
      await load();
      notify('Backup restored.');
    } catch (cause) { notify(cause.message); } finally { setBusy(false); }
  };

  if (authLoading) return <div className="admin-loading">Loading admin…</div>;
  if (!session) return <Login onSuccess={afterLogin} />;
  const canEdit = ['owner', 'editor'].includes(profile?.role);
  const settingsWithOptions = { ...settings, imageOptions: images };
  return <>
    <CustomScrollbar />
    <header className="admin-topbar"><a className="admin-brand" href="/sarang.bg/"><span className="brand-mark" />sarang<span className="brand-dot">.</span>bg <small>admin</small></a><div className="admin-account"><span>{session.user.email}</span><span className="role-badge">{profile?.role || 'viewer'}</span><button type="button" className="text-button" onClick={logout}>Sign out</button></div></header>
    <div className="admin-layout"><aside className="admin-sidebar"><span className="eyebrow">Workspace</span>{tabs.map(([id, label]) => <button type="button" key={id} className={tab === id ? 'is-current' : ''} onClick={() => setTab(id)}>{label}{id === 'admins' && profile?.role !== 'owner' && <small>owner</small>}</button>)}<a className="text-button" href="/sarang.bg/">Public gallery ↗</a></aside><main className="admin-main">{notice && <div className="notice" role="status">{notice}</div>}{tab === 'overview' && <Overview images={images} activity={activity} adminCount={adminCount} onTab={setTab} />}{tab === 'images' && <ImagesPanel images={images} canEdit={canEdit} onEdit={setEditing} onTogglePublish={togglePublish} onDelete={removeImage} onBulk={bulk} onNew={() => setEditing({})} />}{tab === 'settings' && <SettingsPanel settings={settingsWithOptions} setSettings={setSettings} onSave={saveSettings} busy={busy} />}{tab === 'activity' && <ActivityPanel activity={activity} />}{tab === 'backups' && (profile?.role === 'owner' ? <BackupTools onBackup={() => makeBackup(images)} onRestore={restoreBackup} busy={busy} /> : <div className="permission-note">Only the owner can create and restore backups.</div>)}{tab === 'admins' && <AdminUsers profile={profile} session={session} onChanged={async (message) => { await load(); notify(message); }} notify={notify} />}</main></div>
    {editing && <ImageEditor image={editing.id ? editing : null} existingIds={images.map((image) => image.id)} onSave={saveImage} onClose={() => setEditing(null)} busy={busy} />}
  </>;
}
