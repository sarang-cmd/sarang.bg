import { client, adminAuth } from './auth.js';

const unwrap = (result) => {
  if (result.error) throw new Error(result.error.message || 'The request failed.');
  return result.data;
};

export const getSession = () => unwrap(client.auth.getSession());
export const signIn = (email, password) => unwrap(client.auth.signIn.email({ email, password }));
export const signOut = () => unwrap(client.auth.signOut());

export const listImages = () => unwrap(client.from('images').select('*').order('created_at', { ascending: true }));
export const insertImage = (image) => unwrap(client.from('images').insert(image).select().single());
export const updateImage = (id, patch) => unwrap(client.from('images').update(patch).eq('id', id).select().single());
export const deleteImage = (id) => unwrap(client.from('images').delete().eq('id', id));

export const getSettings = () => unwrap(client.from('settings').select('*').eq('id', 'site').single());
export const upsertSettings = (value) => unwrap(client.from('settings').upsert({ id: 'site', value, updated_at: new Date().toISOString() }).select().single());

export const listAdmins = () => unwrap(client.from('admin_users').select('*').order('created_at', { ascending: true }));
export const upsertAdmin = (admin) => unwrap(client.from('admin_users').upsert(admin).select().single());
export const deleteAdmin = (authUserId) => unwrap(client.from('admin_users').delete().eq('auth_user_id', authUserId));

export const listBackups = () => unwrap(client.from('backups').select('*').order('created_at', { ascending: false }).limit(20));
export const createBackup = (backup) => unwrap(client.from('backups').insert(backup).select().single());
export const listActivity = () => unwrap(client.from('activity_log').select('*').order('created_at', { ascending: false }).limit(30));
export const logActivity = (actor, action, details = {}) => unwrap(client.from('activity_log').insert({ actor, action, details }));

export const adminListUsers = (query = {}) => unwrap(adminAuth.admin.listUsers({ query: { limit: 100, ...query } }));
export const adminCreateUser = (input) => unwrap(adminAuth.admin.createUser(input));
export const adminSetRole = (userId, role) => unwrap(adminAuth.admin.setRole({ userId, role }));
export const adminSetPassword = (userId, newPassword) => unwrap(adminAuth.admin.setUserPassword({ userId, newPassword }));
export const adminBanUser = (userId, banReason) => unwrap(adminAuth.admin.banUser({ userId, banReason }));
export const adminUnbanUser = (userId) => unwrap(adminAuth.admin.unbanUser({ userId }));
export const adminRevokeSessions = (userId) => unwrap(adminAuth.admin.revokeUserSessions({ userId }));
export const adminRemoveUser = (userId) => unwrap(adminAuth.admin.removeUser({ userId }));
