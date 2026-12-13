
import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

/**
 * @fileOverview Secure multi-project Admin SDK initialization.
 * Initializes instances for both Project A and Project B on the server.
 */

function normalizePrivateKey(raw?: string): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  cleaned = cleaned.replace(/\\n/g, '\n').replace(/\r\n/g, '\n');

  if (!cleaned.includes('-----BEGIN') && cleaned.length > 32) {
    try {
      const decoded = Buffer.from(cleaned, 'base64').toString('utf8').trim();
      if (decoded.includes('-----BEGIN') && decoded.includes('-----END')) {
        cleaned = decoded.replace(/\r\n/g, '\n');
      }
    } catch {
      // Ignore base64 decode errors and validate below
    }
  }

  if (cleaned.includes('-----BEGIN') && cleaned.includes('-----END')) {
    return cleaned;
  }

  return null;
}

function ensurePrimaryApp(): admin.app.App {
  const existing = admin.apps.find((app) => app?.name === 'primary');
  if (existing) return existing;

  return admin.initializeApp(
    {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
    },
    'primary'
  );
}

function ensureSecondaryApp(): admin.app.App | null {
  const existing = admin.apps.find((app) => app?.name === 'secondary');
  if (existing) return existing;

  const projectId = process.env.SECOND_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.SECOND_FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.SECOND_FIREBASE_PRIVATE_KEY);

  if (!projectId) {
    return null;
  }

  if (!clientEmail || !privateKey) {
    console.warn(
      'Admin Node: Secondary Firebase credentials are incomplete or not a valid PEM private key. Falling back to primary project.'
    );
    return null;
  }

  try {
    return admin.initializeApp(
      {
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        databaseURL: `https://${projectId}.firebaseio.com`,
        storageBucket: process.env.SECOND_FIREBASE_STORAGE_BUCKET,
      },
      'secondary'
    );
  } catch (error) {
    console.error('Admin Node: Secondary Init Fault:', error);
    return null;
  }
}

// Helper to get instances
export const getPrimaryAdmin = () => ensurePrimaryApp();
export const getSecondaryAdmin = () => ensureSecondaryApp() ?? ensurePrimaryApp();

// Exporting core services
export const primaryFirestore = () => {
  const app = getPrimaryAdmin();
  const databaseId = firebaseConfig.firestoreDatabaseId;
  return databaseId && databaseId !== '(default)' ? getFirestore(app, databaseId) : getFirestore(app);
};
export const secondaryFirestore = () => getFirestore(getSecondaryAdmin());
export const primaryAuth = () => getPrimaryAdmin().auth();
export const secondaryAuth = () => getSecondaryAdmin().auth();
