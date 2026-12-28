import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5184' },
  webServer: {
    // Osobny port, więc testy mogą działać obok otwartego podglądu na 5183.
    command: 'npm run build && npx vite preview --port 5184 --bypass-lock',
    url: 'http://localhost:5184',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } },
  ],
});
