import order from './data/order.json' with { type: 'json' }

export { order }

// Оплата меняет состояние счёта, но не этап обработки заявки.
const steps = { received: 0, matching: 1, review: 2, approved: 3, paid: 3 } as const
export type Scenario = keyof typeof steps
type Payment = 'unissued' | 'unpaid' | 'paid'
type Row = (typeof order.items)[number]

const noOffer = {
  supplierName: null,
  supplierSku: null,
  unitPriceKopecks: null,
  lineTotalKopecks: null,
  shippingEta: null,
}

export type Item = Pick<Row, 'id' | 'clientName' | 'quantity' | 'unit'> & (
  | {
      status: 'matched'
      supplierName: string
      supplierSku: string
      unitPriceKopecks: number
      lineTotalKopecks: number
      shippingEta: string
    }
  | ({ status: 'pending' | 'unavailable' } & typeof noOffer)
)

function readItem(row: Row): Item {
  const { id, clientName, quantity, unit, status } = row
  if (!Number.isSafeInteger(id) || id < 1 || !clientName.trim() || !unit.trim()
    || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error(`Некорректная позиция №${id}`)
  }
  const { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta } = row
  if (status === 'pending' && supplierName === null && supplierSku === null
    && unitPriceKopecks === null && lineTotalKopecks === null && shippingEta === null) {
    return { id, clientName, quantity, unit, status, ...noOffer }
  }
  if (status !== 'matched' || !supplierName?.trim() || !supplierSku?.trim() || !shippingEta?.trim()
    || unitPriceKopecks === null || !Number.isSafeInteger(unitPriceKopecks) || unitPriceKopecks < 0
    || lineTotalKopecks !== quantity * unitPriceKopecks || !Number.isSafeInteger(lineTotalKopecks)) {
    throw new Error(`Некорректное предложение по позиции №${id}`)
  }
  return { id, clientName, quantity, unit, status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta }
}

function summarize(items: Item[]) {
  const matched = items.filter(item => item.status === 'matched')
  return {
    matchedCount: matched.length,
    pendingCount: items.filter(item => item.status === 'pending').length,
    totalKopecks: matched.length ? matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0) : null,
  }
}

export function validateOrder(source: typeof order): Item[] {
  const items = source.items.map(readItem)
  const { matchedCount, totalKopecks } = summarize(items)
  if (source.totalCount !== items.length || new Set(items.map(item => item.id)).size !== items.length
    || source.processedCount !== matchedCount || source.totalKopecks !== totalKopecks
    || !Number.isSafeInteger(totalKopecks) || source.currency !== 'RUB') {
    throw new Error('Проверьте номера позиций, количество и итог заявки')
  }
  if (!source.payer.isFictional || !source.invoice.isTraining || source.paymentStatus !== 'unpaid'
    || source.invoice.number !== `DEMO-${source.number}`) {
    throw new Error('Ожидается учебная заявка с неоплаченным счётом')
  }
  return items
}

const original = validateOrder(order)

export function getOrder(scenario: Scenario) {
  const items = original.map((item): Item => {
    if (scenario === 'received') return { ...item, ...noOffer, status: 'pending' }
    // В демо поставщик не смог предложить последнюю позицию. Состав PDF не меняется.
    if (scenario !== 'matching' && item.status === 'pending') return { ...item, status: 'unavailable' }
    return { ...item }
  })
  const payment: Payment = scenario === 'received' ? 'unissued' : scenario === 'paid' ? 'paid' : 'unpaid'
  return { items, ...summarize(items), step: steps[scenario], payment }
}
