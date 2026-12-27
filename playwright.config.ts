import { defineConfig, devices } from '@playwright/test';
export default defineConfig({ testDir: 'e2e', timeout: 40000, workers: 4, outputDir: process.env.PW_OUT ?? 'test-results', reporter: 'line', use: { baseURL: 'http://localhost:4173/', locale: 'ko-KR', viewport: { width: 1280, height: 800 } }, webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: true },
  projects: [{ name: 'web', use: { browserName: 'chromium' } }, { name: 'phone', use: { ...devices['Pixel 7'] } }] });
