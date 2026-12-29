import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';

const database = mkdtempSync('.local-db-test-');
export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: {
    baseURL: 'http://localhost:3100',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: 'npm run db:migrate && npm run db:seed && npm run start -- --hostname localhost --port 3100',
    url: 'http://localhost:3100/login',
    env: { LOCAL_DB_PATH: database, DATABASE_URL: '', MIGRATION_DATABASE_URL: '', REGISTRATION_OPEN: '1', NOTEBOOK_SYNC_ENABLED: '1', NOTEBOOK_OCR_ENABLED: '0' },
    timeout: 90_000,
  },
});
