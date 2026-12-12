import 'dotenv/config';

export const PORT = Number(process.env.PORT || 3000);
export const HOST = process.env.HOST || '127.0.0.1';
export const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

/** Liest eine Umgebungsvariable (leerer String, wenn nicht gesetzt). */
export const env = (key) => (process.env[key] || '').trim();

/** Redirect-URI, die in der jeweiligen Developer-Konsole eingetragen werden muss. */
export const redirectUri = (platform) => `${BASE_URL}/auth/${platform}/callback`;
