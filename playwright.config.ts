import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4180/',
    trace: 'retain-on-failure',
    launchOptions: {args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']},
  },
  projects: [
    {name: 'mobile', use: {...devices['Pixel 7'], browserName: 'chromium'}},
    {name: 'desktop', use: {...devices['Desktop Chrome'], viewport: {width: 1280, height: 900}}},
  ],
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4180 --strictPort',
    url: 'http://127.0.0.1:4180/',
    reuseExistingServer: !process.env.CI,
  },
});
