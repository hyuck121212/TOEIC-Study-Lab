import { defineConfig, devices } from '@playwright/test';
const port = Number(process.env.PW_PORT ?? 4187), base = `http://localhost:${port}/`; // 다른 프로젝트의 미리보기를 잘못 열지 않도록 이미 떠 있는 서버는 쓰지 않는다
export default defineConfig({ testDir: 'e2e', timeout: 40000, workers: 4, outputDir: process.env.PW_OUT ?? 'test-results', reporter: 'line', use: { baseURL: base, locale: 'ko-KR', viewport: { width: 1280, height: 800 } }, webServer: { command: `npx vite preview --port ${port} --strictPort`, url: base, reuseExistingServer: false },
  projects: [{ name: 'web', use: { browserName: 'chromium' } }, { name: 'phone', use: { ...devices['Pixel 7'] } }] });
