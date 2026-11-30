import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import {
  INITIAL_PROPERTIES,
  INITIAL_ENQUIRIES,
  INITIAL_MANDATES,
  INITIAL_SITE_CONTENT,
  INITIAL_ADMIN_USERS,
} from './src/data/seedData.ts';
import type {
  Property,
  Enquiry,
  BuyerMandate,
  SiteContent,
  AdminUser,
} from './src/types/index.ts';

dotenv.config();

interface LegacySnapshot {
  properties: Property[];
  enquiries: Enquiry[];
  mandates: BuyerMandate[];
  siteContent: SiteContent;
  adminUsers: AdminUser[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const LEGACY_UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const PUBLIC_UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function loadMigrationSnapshot(): LegacySnapshot {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LegacySnapshot>;
      return {
        properties: Array.isArray(parsed.properties) ? parsed.properties : INITIAL_PROPERTIES,
        enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : INITIAL_ENQUIRIES,
        mandates: Array.isArray(parsed.mandates) ? parsed.mandates : INITIAL_MANDATES,
        siteContent: parsed.siteContent ?? INITIAL_SITE_CONTENT,
        adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : INITIAL_ADMIN_USERS,
      };
    }
  } catch (err) {
    console.error('Could not read legacy store.json for migration snapshot:', err);
  }
  return {
    properties: INITIAL_PROPERTIES,
    enquiries: INITIAL_ENQUIRIES,
    mandates: INITIAL_MANDATES,
    siteContent: INITIAL_SITE_CONTENT,
    adminUsers: INITIAL_ADMIN_USERS,
  };
}

async function startServer() {
  const app = express();

  // Read-only pre-migration snapshot used strictly for one-time Firestore initialization
  app.get('/api/migration/snapshot', (_req, res) => {
    const snapshot = loadMigrationSnapshot();
    const publicSafeProperties = snapshot.properties.map(({ saleRemarks: _omit, ...rest }) => rest);
    res.json({
      ...snapshot,
      properties: publicSafeProperties,
    });
  });

  // Serve any preserved legacy uploaded assets safely
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }

    const publicTarget = path.resolve(PUBLIC_UPLOAD_DIR, filename);
    const legacyTarget = path.resolve(LEGACY_UPLOAD_DIR, filename);

    if (publicTarget.startsWith(PUBLIC_UPLOAD_DIR + path.sep) && fs.existsSync(publicTarget)) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.sendFile(publicTarget);
      return;
    }

    if (legacyTarget.startsWith(LEGACY_UPLOAD_DIR + path.sep) && fs.existsSync(legacyTarget)) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      res.sendFile(legacyTarget);
      return;
    }

    res.status(404).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Tumkur Realtors server running on http://0.0.0.0:${port}`);
  });
}

startServer();
