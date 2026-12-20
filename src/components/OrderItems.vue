<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowRight, ChevronRight, Clock3, PackageOpen, Search, SearchX, X } from '@lucide/vue'
import type { Item, getOrder } from '../order'
import { money, productImage, shippingTerm } from '../format'
import ItemDetails from './ItemDetails.vue'

const props = defineProps<{ snapshot: ReturnType<typeof getOrder> }>()
type Filter = 'all' | 'matched' | 'unmatched'
const filter = ref<Filter>('all')
const query = ref('')
const selected = ref<Item>()
const unmatchedButton = ref<HTMLButtonElement>()
const section = ref<HTMLElement>()
const input = ref<HTMLInputElement>()

const labels = computed(() => props.snapshot.pendingCount
  ? { short: 'В подборе', row: 'Подбираем товар' }
  : { short: 'Нет в наличии', row: 'Нет у поставщика' })

function searchable(value: string) {
  return value.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^а-яa-z0-9]/g, '')
}

const visibleIds = computed(() => {
  const needle = searchable(query.value)
  return new Set(props.snapshot.items.filter(item => {
    if (filter.value === 'matched' && item.status !== 'matched') return false
    if (filter.value === 'unmatched' && item.status === 'matched') return false
    return [item.clientName, item.supplierName, item.supplierSku]
      .some(field => field && searchable(field).includes(needle))
  }).map(item => item.id))
})

function reset() {
  filter.value = 'all'
  query.value = ''
}

async function showUnmatched() {
  query.value = ''
  filter.value = 'unmatched'
  await nextTick()
  unmatchedButton.value?.focus({ preventScroll: true })
  section.value?.scrollIntoView({ block: 'start' })
}
defineExpose({ showUnmatched })
</script>

<template>
  <section class="items card" aria-labelledby="lines-heading" ref="section">
    <div class="items-top">
      <h2 id="lines-heading">Состав заявки</h2>
      <div class="filters" role="group" aria-label="Статус позиций">
        <button :aria-pressed="filter === 'all'" @click="filter = 'all'">
          Все <span>{{ snapshot.items.length }}</span>
        </button>
        <button v-if="snapshot.matchedCount" :aria-pressed="filter === 'matched'" @click="filter = 'matched'">
          Подобрано <span>{{ snapshot.matchedCount }}</span>
        </button>
        <button ref="unmatchedButton" :aria-pressed="filter === 'unmatched'" @click="filter = 'unmatched'">
          {{ labels.short }} <span>{{ snapshot.items.length - snapshot.matchedCount }}</span>
        </button>
      </div>
      <div class="search">
        <Search :size="17" />
        <input ref="input" v-model="query" type="search" aria-label="Поиск по названию или артикулу"
          placeholder="Название или артикул" @keydown.esc="query = ''">
        <button v-if="query" class="icon" aria-label="Очистить поиск" @click="query = ''; input?.focus()">
          <X :size="16" />
        </button>
      </div>
    </div>
    <p class="sr-only" role="status">Найдено позиций: {{ visibleIds.size }}</p>
    <table aria-labelledby="lines-heading">
      <thead>
        <tr>
          <th scope="col" class="num">№</th>
          <th scope="col" class="requested">Ваша заявка</th>
          <th scope="col" class="offered">Предложение поставщика</th>
          <th scope="col" class="qty">Кол-во</th>
          <th scope="col" class="price">Цена за ед.</th>
          <th scope="col" class="sum">Сумма</th>
          <th scope="col" class="eta">Отгрузка <span>после оплаты</span></th>
        </tr>
      </thead>
      <tbody>
        <!-- При печати сохраняется вся заявка независимо от текущего фильтра. -->
        <tr v-for="item in snapshot.items" :key="item.id"
          :class="[item.status, { filtered: !visibleIds.has(item.id) }]" @click="selected = item">
          <td class="num">{{ item.id }}</td>
          <td class="requested">
            <button class="open-line" :aria-label="'Открыть позицию ' + item.id + '. ' + item.clientName"
              aria-haspopup="dialog" @click.stop="selected = item">
              {{ item.clientName }}
              <ChevronRight class="mobile" :size="18" />
            </button>
          </td>
          <td class="offered">
            <div class="offer">
              <ArrowRight class="pair" :size="16" />
              <template v-if="item.status === 'matched'">
                <img :src="productImage(item.id)" width="54" height="54" alt="">
                <div>
                  <span class="mobile">Предложение поставщика</span>
                  {{ item.supplierName }}
                  <small>{{ item.supplierSku }}</small>
                </div>
              </template>
              <div v-else class="not-priced">
                <span><Clock3 v-if="item.status === 'pending'" :size="16" /><PackageOpen v-else :size="16" />{{ labels.row }}</span>
                <small>Не входит в сумму счёта</small>
              </div>
            </div>
          </td>
          <td class="qty"><span class="mobile">Кол-во</span>{{ item.quantity }} {{ item.unit }}</td>
          <template v-if="item.status === 'matched'">
            <td class="price"><span class="mobile">Цена за ед.</span>{{ money(item.unitPriceKopecks) }}</td>
            <td class="sum"><span class="mobile">Сумма</span>{{ money(item.lineTotalKopecks) }}</td>
            <td class="eta"><span class="mobile">Отгрузка после оплаты</span>{{ shippingTerm(item.shippingEta) }}</td>
          </template>
          <template v-else>
            <td v-for="col in ['price', 'sum', 'eta']" :key="col" :class="col">—</td>
          </template>
        </tr>
      </tbody>
    </table>
    <div v-if="!visibleIds.size" class="empty">
      <SearchX :size="30" />
      <strong>Ничего не найдено</strong>
      <p>Проверьте название, артикул или фильтр.</p>
      <button class="secondary" @click="reset">Показать все позиции</button>
    </div>
    <div class="bottom-line">
      <button v-if="filter !== 'all' || query" class="text-btn" @click="reset">Сбросить фильтры</button>
      <span v-if="snapshot.totalKopecks !== null">
        Всего по счёту за {{ snapshot.matchedCount }} позиций
        <strong>{{ money(snapshot.totalKopecks) }}</strong>
      </span>
      <span v-else>Сумма появится после подбора</span>
    </div>
  </section>
  <ItemDetails v-if="selected" :item="selected" @close="selected = undefined" />
</template>
