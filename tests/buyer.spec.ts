import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Сценарии демо' }).click()
  await page.getByRole('button', { name }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto(process.env.DEMO_URL!)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Заявка №\s*853933/)
})

test('Исходная заявка, сумма и оригинал PDF', async ({ page }) => {
  await expect(page.getByText('Подобрано 9 из 10 позиций')).toBeVisible()
  await expect(page.locator('[aria-current=step]')).toContainText('Подбор')
  const invoice = page.getByRole('region', { name: 'Счёт' })
  await expect(invoice).toContainText('Не оплачен')
  await expect(invoice).toContainText('131 786 ₽')
  await expect(invoice).toContainText('сумма может измениться')
  const rows = page.locator('tbody tr:visible')
  await expect(rows).toHaveCount(10)
  for (const text of ['Труба НПВХ', 'Труба ПВХ Sinikon', '8 шт.', '2 038 ₽', '16 304 ₽', '2–3 рабочих дня']) {
    await expect(rows.first()).toContainText(text)
  }
  await expect(rows.nth(7)).toContainText('5–7 рабочих дней')
  expect(await page.evaluate(() => Array.from(document.images).filter(img => img.naturalWidth > 0).length)).toBe(11)
  const download = page.waitForEvent('download')
  await invoice.getByRole('link', { name: /Скачать счёт/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('invoice-demo.pdf')
  expect(await readFile(await file.path())).toEqual(await readFile('public/materials/invoice-demo.pdf'))
})

test('Уточнение, поиск по обеим сторонам заявки и артикулу, печать без фильтра', async ({ page }) => {
  const search = page.getByRole('searchbox')
  const rows = page.locator('tbody tr:visible')
  await search.fill('нпвх')
  await expect(rows).toHaveCount(2)
  await search.fill('sinikon')
  await expect(rows).toHaveCount(1)
  await search.fill('demo 009')
  await expect(rows.first()).toContainText('Клапан обратный DN110')
  await rows.first().click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('5-7 рабочих дней после оплаты')
  await expect(modal).toContainText('17 242 ₽')
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await page.getByRole('button', { name: 'Что ещё подбирают' }).click()
  await expect(search).toHaveValue('')
  await expect(rows).toHaveCount(1)
  for (const text of ['Тройник DN160/110 45°', '4 шт.', 'Не входит в сумму счёта']) {
    await expect(rows.first()).toContainText(text)
  }
  await expect(rows.first()).not.toContainText('₽')
  await expect(page.locator('.bottom-line')).toContainText('131 786 ₽')
  await search.fill('нет совпадений')
  await expect(page.getByText('Ничего не найдено')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(rows).toHaveCount(10)
  await expect(page.locator('.print-only')).toContainText('Учебный адрес')
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: 'Показать все позиции' }).click()
  await expect(rows).toHaveCount(10)
})

test('Согласование предложения отделено от поступления оплаты', async ({ page }) => {
  const approve = page.getByRole('button', { name: 'Согласовать 9 позиций' })
  await choose(page, 'Заявка принята')
  await expect(page.getByText('Не выставлен')).toBeVisible()
  await expect(page.getByRole('link', { name: /Скачать/ })).toHaveCount(0)
  await expect(page.locator('tbody')).not.toContainText('₽')
  await choose(page, 'Нужно согласование')
  await expect(page.locator('[aria-current=step]')).toContainText('Предложение')
  await expect(page.getByText('Нет у поставщика', { exact: true })).toBeVisible()
  await approve.click()
  await expect(page.getByRole('dialog')).toContainText('131 786 ₽')
  await page.getByRole('button', { name: 'Вернуться' }).click()
  await approve.click()
  await page.getByRole('button', { name: 'Подтвердить' }).click()
  await expect(page.locator('[aria-current=step]')).toContainText('Согласована')
  await expect(page.getByText('Не оплачен')).toBeVisible()
  await choose(page, 'Счёт оплачен')
  await expect(page.locator('[aria-current=step]')).toContainText('Согласована')
  await expect(page.getByText('Оплачен', { exact: true })).toBeVisible()
  await expect(approve).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Подобрано 9 из 10 позиций')).toBeVisible()
})

test('Реквизиты открываются и закрываются с клавиатуры', async ({ page }) => {
  const company = page.getByRole('button', { name: 'ООО Учебный покупатель' })
  await company.focus()
  await page.keyboard.press('Enter')
  const modal = page.getByRole('dialog')
  await expect(modal).toHaveAccessibleName('Реквизиты плательщика')
  for (const value of ['0000000000', '000000000', 'Учебный адрес, дом 0', 'buyer@example.com']) {
    await expect(modal.getByText(value, { exact: true })).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(company).toBeFocused()
})

test('Адаптивная вёрстка, полная ширина названия и срока в мобильной карточке', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 600, 768, 960, 961, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const metrics = await page.locator('tbody tr').first().evaluate(row => {
      const col = (selector: string) => row.querySelector(selector)!.getBoundingClientRect().width
      return {
        fullWidth: document.documentElement.scrollWidth,
        card: row.getBoundingClientRect().width,
        title: col('.requested'), term: col('.eta'),
      }
    })
    expect(metrics.fullWidth).toBeLessThanOrEqual(width)
    if (width <= 960) {
      expect(Math.min(metrics.title, metrics.term)).toBeGreaterThan(metrics.card * .78)
    }
  }
  await page.setViewportSize({ width: 320, height: 640 })
  await choose(page, 'Нужно согласование')
  await expect(page.getByRole('button', { name: 'Согласовать 9 позиций' })).toBeInViewport()
  await page.getByRole('button', { name: 'Открыть позицию 1.' }).click()
  await expect(page.getByRole('dialog')).toContainText('DEMO-001')
  await page.getByRole('button', { name: 'Закрыть' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('Проверки axe для основной страницы и мобильного окна реквизитов', async ({ page }) => {
  async function check() {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([])
  }
  await check()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Реквизиты', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await check()
})
