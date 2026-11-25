import { expect, test, type Page } from '@playwright/test'

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000'
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || ''
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || ''

async function loginAsAdmin(page: Page) {
  if (
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    ADMIN_EMAIL.includes('REPLACE_WITH') ||
    ADMIN_EMAIL === 'your-admin@example.com'
  ) {
    throw new Error('Set real E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD before running E2E tests.')
  }

  const loginRes = await page.request.post(`${BASE_URL}/api/users/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  if (!loginRes.ok()) {
    throw new Error(`Admin login failed (${loginRes.status()}): ${await loginRes.text()}`)
  }

  const meRes = await page.request.get(`${BASE_URL}/api/users/me`)
  if (!meRes.ok()) {
    throw new Error(`Session check /api/users/me failed (${meRes.status()})`)
  }
}

test.describe('Quick Lineup & Fixture Importer E2E', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test('opens lineup form, toggles Quick Team Sheet Importer, and prepares preview', async ({
    page,
  }) => {
    await page.goto(`${BASE_URL}/admin/collections/lineups/create`)
    await page.waitForLoadState('networkidle')
    await expect(page).not.toHaveURL(/\/admin\/login/)

    const toggleBtn = page.getByRole('button', { name: /Paste Team Sheet/i })
    if (await toggleBtn.isVisible().catch(() => false)) {
      await toggleBtn.click()
    }

    await expect(page.getByText(/Quick Team Sheet Importer/i)).toBeVisible()
    const textarea = page.locator('textarea')
    await textarea.fill('1. GK Test\n9. Striker Test (C)\nSubstitutes:\n12. Sub Test')

    const previewBtn = page.getByRole('button', { name: /Preview & Match/i })
    await expect(previewBtn).toBeEnabled()
  })

  test('renders Quick Fixture Importer on Matches admin list', async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/collections/matches`)
    await page.waitForLoadState('networkidle')
    await expect(page).not.toHaveURL(/\/admin\/login/)

    await expect(page.getByText(/Quick Fixture Importer/i)).toBeVisible()
  })
})
