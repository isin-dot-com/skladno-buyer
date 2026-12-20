import { order } from './order'

const amount = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: order.currency,
  minimumFractionDigits: 0, maximumFractionDigits: 2,
  useGrouping: 'always',
})

export function money(kopecks: number) {
  return amount.format(kopecks / 100)
}

// В таблице условие «после оплаты» вынесено в заголовок.
export function shippingTerm(eta: string) {
  return eta.replace(/ после оплаты$/, '').replace(/(\d)-(\d)/, '$1–$2')
}

export function productImage(id: number) {
  return `${import.meta.env.BASE_URL}products/${id}.webp`
}
