import { createClient } from '@neon/neon-js';
import { createAuthClient } from '@neon/neon-js/auth';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL || 'https://ep-muddy-dust-awaexbdg.neonauth.c-12.us-east-1.aws.neon.tech/neondb/auth';
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL || 'https://ep-muddy-dust-awaexbdg.apirest.c-12.us-east-1.aws.neon.tech/neondb/rest/v1';

export const client = createClient({
  auth: { url: authUrl },
  dataApi: { url: dataApiUrl },
});
export const adminAuth = createAuthClient(authUrl);
