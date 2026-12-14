import { createClient } from '@neon/neon-js';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-muddy-dust-awaexbdg.neonauth.c-12.us-east-1.aws.neon.tech/neondb/auth';
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL || 'https://ep-muddy-dust-awaexbdg.apirest.c-12.us-east-1.aws.neon.tech/neondb/rest/v1';
const client = createClient({
  auth: { url: authUrl, allowAnonymous: true },
  dataApi: { url: dataApiUrl },
});

export async function fetchPublishedImages() {
  const { data, error } = await client.from('images').select('*').eq('published', true).order('created_at', { ascending: true });
  if (error) throw new Error(error.message || 'Could not load published images.');
  return (data || []).map((image) => ({
    ...image,
    shortTitle: image.short_title || image.title,
    editLabel: image.edit_label || 'Expanded',
    promptNote: image.prompt_note || '',
    original: image.original || null,
    altered: image.altered,
    identical: Boolean(image.identical),
    published: image.published !== false,
  }));
}

export async function fetchSiteSettings() {
  const { data, error } = await client.from('settings').select('*').eq('id', 'site').single();
  if (error) throw new Error(error.message || 'Could not load site settings.');
  return data?.value || {};
}
