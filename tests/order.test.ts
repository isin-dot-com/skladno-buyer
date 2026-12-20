import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getOrder, order, validateOrder, type Scenario } from '../src/order.ts'

test('Заявка № 853933 совпадает с исходными строками и суммами учебного счёта', () => {
  const { items, totalKopecks } = getOrder('matching')
  assert.equal(order.number, '853933')
  assert.deepEqual(items, order.items)
  const lines = items.filter(item => item.status === 'matched')
  assert.deepEqual(lines.map(item => item.lineTotalKopecks / 100),
    [16_304, 28_960, 4_920, 4_550, 5_880, 3_710, 1_520, 48_700, 17_242])
  assert.equal(lines.reduce((sum, item) => sum + item.unitPriceKopecks * item.quantity, 0), totalKopecks)
  assert.equal(totalKopecks, 13_178_600)
  assert.equal(items.find(item => item.status === 'pending')?.id, 10)
})

const stages = [
  ['received', 0, 'unissued', 0, 10],
  ['matching', 1, 'unpaid', 9, 1],
  ['review', 2, 'unpaid', 9, 0],
  ['approved', 3, 'unpaid', 9, 0],
  ['paid', 3, 'paid', 9, 0],
] as const satisfies readonly [Scenario, number, string, number, number][]

for (const [scenario, step, payment, matchedCount, pendingCount] of stages) {
  test(`${scenario} — этап, оплата, исходный запрос и состав предложения`, () => {
    const { items, ...summary } = getOrder(scenario)
    assert.deepEqual(summary, {
      step, payment, matchedCount, pendingCount, totalKopecks: matchedCount ? 13_178_600 : null,
    })
    assert.equal(items.length, 10)
    for (const [index, item] of items.entries()) {
      const source = order.items[index]
      assert.ok(source)
      if (index < matchedCount) {
        assert.deepEqual(item, source)
      } else {
        const { id, clientName, quantity, unit } = source
        assert.deepEqual(item, {
          id, clientName, quantity, unit, status: pendingCount ? 'pending' : 'unavailable',
          supplierName: null, supplierSku: null, unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null,
        })
      }
    }
  })
}

test('Изменения в одном сценарии не затрагивают другие сценарии и исходный JSON', () => {
  const before = structuredClone(order.items)
  const item = getOrder('approved').items[0]
  assert.ok(item)
  item.quantity = 0
  assert.deepEqual(order.items, before)
  assert.deepEqual(getOrder('matching').items, before)
})

test('Несогласованные данные отклоняются до показа покупателю', () => {
  for (const patch of [
    { totalKopecks: 13_178_601 }, { processedCount: 10 }, { totalCount: 9 }, { currency: 'USD' },
    { invoice: { ...order.invoice, isTraining: false } }, { payer: { ...order.payer, isFictional: false } },
  ]) {
    assert.throws(() => validateOrder({ ...order, ...patch }))
  }
  for (const patch of [
    { id: 2 }, { quantity: 0 }, { supplierName: null }, { status: 'unknown' },
    { lineTotalKopecks: 1 }, { unitPriceKopecks: 203_800.5 }, { unitPriceKopecks: -1 },
  ]) {
    const invalid = structuredClone(order)
    const first = invalid.items[0]
    assert.ok(first)
    Object.assign(first, patch)
    assert.throws(() => validateOrder(invalid))
  }
  const invalid = structuredClone(order)
  const pending = invalid.items.find(row => row.status === 'pending')
  assert.ok(pending)
  pending.lineTotalKopecks = 0
  assert.throws(() => validateOrder(invalid))
})
