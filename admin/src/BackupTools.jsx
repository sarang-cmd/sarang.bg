export default function BackupTools({ onBackup, onRestore, busy }) {
  return (
    <section className="admin-section">
      <div className="section-heading"><div><span className="eyebrow">Safety first</span><h2>Backups and restore</h2><p>Download a complete backup, including image data where available. A copy is also recorded in Neon.</p></div></div>
      <div className="backup-actions"><button type="button" className="button button-primary" disabled={busy} onClick={onBackup}>{busy ? 'Working…' : 'Create backup ZIP'}</button><label className="button button-outline">Restore from backup<input type="file" accept=".zip,.json" hidden onChange={(event) => { const file = event.target.files[0]; if (file) onRestore(file); event.target.value = ''; }} /></label></div>
      <div className="backup-notes"><h3>What is included</h3><ul><li>Image metadata, prompts, credits, and publication settings</li><li>Original and altered image data for uploaded images</li><li>Static images fetched from the public site when the host allows it</li><li>Admin activity and owner-only admin list</li></ul><p>Restoring replaces entries with the same IDs. Download a backup first if you need a rollback point.</p></div>
    </section>
  );
}
