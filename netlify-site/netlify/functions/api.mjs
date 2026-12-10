// Netlify Function: sve /api/* rute Balkan Legends sajta
import { getStore } from '@netlify/blobs';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createApp } from '../lib/core.mjs';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

async function verifyGoogle(credential, clientId) {
  const { payload } = await jwtVerify(credential, GOOGLE_JWKS, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: clientId,
  });
  return {
    email: payload.email,
    email_verified: payload.email_verified === true || payload.email_verified === 'true',
    name: payload.name,
    picture: payload.picture,
  };
}

let app = null;

export default async (req) => {
  if (!app) {
    app = createApp({
      store: getStore({ name: 'balkan-legends', consistency: 'strong' }),
      verifyGoogle,
      env: {
        GOOGLE_CLIENT_ID: Netlify.env.get('GOOGLE_CLIENT_ID'),
        FOUNDER_EMAILS: Netlify.env.get('FOUNDER_EMAILS'),
        SESSION_SECRET: Netlify.env.get('SESSION_SECRET'),
      },
    });
  }
  return app(req);
};

export const config = { path: '/api/*' };
