import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: 'tests/*.spec.ts',
  forbidOnly: !!process.env.CI,
  use: {
    channel: process.env.PW_CHANNEL,
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  globalSetup: './tests/preview.ts',
})
