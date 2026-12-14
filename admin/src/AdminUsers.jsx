import { useEffect, useState } from 'react';
import { adminBanUser, adminCreateUser, adminListUsers, adminRemoveUser, adminRevokeSessions, adminSetPassword, adminSetRole, adminUnbanUser, deleteAdmin, listAdmins, upsertAdmin } from './api.js';

export default function AdminUsers({ profile, session, onChanged, notify }) {
  const [users, setUsers] = useState([]);
  const [appAdmins, setAppAdmins] = useState([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('editor');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [authUsers, appUsers] = await Promise.all([adminListUsers(), listAdmins()]);
      setUsers(authUsers.users || []);
      setAppAdmins(appUsers || []);
    } catch (cause) {
      setError(cause.message);
    }
  };
  useEffect(() => { load(); }, []);
  const act = async (key, action, message) => {
    setBusy(key);
    setError('');
    try {
      await action();
      await load();
      onChanged(message);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy('');
    }
  };
  const add = async (event) => {
    event.preventDefault();
    await act('add', async () => {
      const result = await adminCreateUser({ email: newEmail, password: newPassword, name: newName, role: 'user' });
      const user = result.user || result;
      await upsertAdmin({ auth_user_id: user.id, email: newEmail, name: newName, role: newRole });
      setNewEmail('');
      setNewName('');
      setNewPassword('');
      setNewRole('editor');
    }, 'Admin user created.');
  };
  const changeRole = async (user, role) => act(`role-${user.id}`, async () => {
    await adminSetRole(user.id, role === 'owner' ? 'admin' : 'user');
    await upsertAdmin({ auth_user_id: user.id, email: user.email, name: user.name, role });
  }, 'Role updated.');
  const resetPassword = async (user) => {
    const password = window.prompt(`New password for ${user.email} (at least 12 characters)`);
    if (!password) return;
    if (password.length < 12) {
      setError('Use at least 12 characters for the new password.');
      return;
    }
    await act(`password-${user.id}`, () => adminSetPassword(user.id, password), 'Password reset.');
  };
  const remove = async (user) => {
    if (!window.confirm(`Delete ${user.email} and revoke their sessions?`)) return;
    await act(`delete-${user.id}`, async () => {
      await adminRemoveUser(user.id);
      await deleteAdmin(user.id);
    }, 'Admin user deleted.');
  };

  if (profile.role !== 'owner') return <div className="permission-note">Only the owner can manage admin users.</div>;
  return (
    <section className="admin-section">
      <div className="section-heading"><div><span className="eyebrow">Owner controls</span><h2>Admin users</h2><p>Create users, assign roles, reset passwords, and control sessions.</p></div></div>
      <form className="inline-form" onSubmit={add}>
        <h3>Add an admin</h3>
        <div className="form-grid"><label><span>Email</span><input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required placeholder="person@example.com" /></label><label><span>Name</span><input value={newName} onChange={(event) => setNewName(event.target.value)} required placeholder="Name" /></label><label><span>Temporary password</span><input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={12} placeholder="At least 12 characters" /></label><label><span>Role</span><select value={newRole} onChange={(event) => setNewRole(event.target.value)}><option value="editor">Editor</option><option value="viewer">Viewer</option><option value="owner">Owner</option></select></label></div>
        <button className="button button-primary" type="submit" disabled={busy === 'add'}>{busy === 'add' ? 'Creating…' : 'Create admin'}</button>
      </form>
      {error && <p className="form-error">{error}</p>}
      <div className="user-list">{users.map((user) => {
        const appAdmin = appAdmins.find((entry) => entry.auth_user_id === user.id);
        const isSelf = user.id === session.user.id;
        return <article className="user-row" key={user.id}><div className="user-row-main"><strong>{user.name || user.email}</strong><span>{user.email}</span><small>{appAdmin?.role || 'viewer'} · Neon role: {user.role || 'user'}{user.banned ? ' · banned' : ''}</small></div><div className="user-row-actions"><select value={appAdmin?.role || 'viewer'} disabled={isSelf || busy} onChange={(event) => changeRole(user, event.target.value)} aria-label={`Role for ${user.email}`}><option value="viewer">Viewer</option><option value="editor">Editor</option><option value="owner">Owner</option></select><button type="button" className="text-button" disabled={busy} onClick={() => resetPassword(user)}>Reset password</button>{user.banned ? <button type="button" className="text-button" disabled={busy} onClick={() => act(`unban-${user.id}`, () => adminUnbanUser(user.id), 'User unbanned.')}>Unban</button> : <button type="button" className="text-button" disabled={isSelf || busy} onClick={() => act(`ban-${user.id}`, () => adminBanUser(user.id, 'Disabled by the owner'), 'User banned.')}>Ban</button>}<button type="button" className="text-button" disabled={busy} onClick={() => act(`sessions-${user.id}`, () => adminRevokeSessions(user.id), 'Sessions revoked.')}>Revoke sessions</button>{!isSelf && <button type="button" className="text-button danger" disabled={busy} onClick={() => remove(user)}>Delete</button>}</div></article>;
      })}</div>
    </section>
  );
}
