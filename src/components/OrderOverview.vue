<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDown, Check, Download, FileText } from '@lucide/vue'
import { order, type Scenario, type getOrder } from '../order'
import { money } from '../format'
import parcel from '../assets/parcel.svg'

const props = defineProps<{ scenario: Scenario; snapshot: ReturnType<typeof getOrder> }>()
defineEmits<{ showUnmatched: []; approve: [] }>()
const steps = ['Принята', 'Подбор товаров', 'Предложение', 'Согласована']
const paymentText = { unpaid: 'Не оплачен', paid: 'Оплачен', unissued: 'Не выставлен' }
const invoicePath = import.meta.env.BASE_URL + order.invoice.url.slice(1)
const description = computed(() => {
  const { matchedCount, items } = props.snapshot
  const unavailable = items.find(row => row.status === 'unavailable')?.clientName
  switch (props.scenario) {
    case 'received':
      return {
        title: 'Заявка принята',
        text: 'Проверяем список и начнём подбирать товары у поставщиков. Пока от вас ничего не требуется.',
      }
    case 'matching':
      return {
        title: `Подобрано ${matchedCount} из ${items.length} позиций`,
        text: 'Пока от вас ничего не требуется. После подбора пришлём предложение на согласование.',
      }
    case 'review':
      return {
        title: 'Проверьте предложение',
        text: `Поставщик не нашёл товар «${unavailable}». Если остальные товары подходят, согласуйте их отдельно.`,
      }
    case 'approved':
      return {
        title: 'Предложение согласовано',
        text: 'Следующий шаг — оплата счёта. В демо платить не нужно. Выберите сценарий «Счёт оплачен», чтобы увидеть результат.',
      }
    case 'paid':
      return {
        title: 'Предложение согласовано',
        text: 'Оплату получили. Готовим товары к отгрузке в сроки, указанные в списке. Дополнительных действий не требуется.',
      }
  }
})
</script>

<template>
  <div class="overview" aria-live="polite">
    <section class="progress card" aria-label="Обработка заявки">
      <img class="illustration" :src="parcel" alt="">
      <div class="intro">
        <h2>{{ description.title }}</h2>
        <p>{{ description.text }}</p>
        <button v-if="scenario === 'matching'" class="text-btn" @click="$emit('showUnmatched')">
          Что ещё подбирают <ArrowDown :size="15" />
        </button>
        <button v-if="scenario === 'review'" class="primary" @click="$emit('approve')">
          Согласовать {{ snapshot.matchedCount }} позиций
        </button>
      </div>
      <ol class="steps" aria-label="Этапы заявки">
        <li v-for="(label, index) in steps" :key="label"
          :class="{ complete: index < snapshot.step || snapshot.step === steps.length - 1 }"
          :aria-current="snapshot.step === index ? 'step' : undefined">
          <span class="step-number">
            <Check v-if="index < snapshot.step || snapshot.step === steps.length - 1" :size="14" :stroke-width="3"/>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span v-if="index === 1" class="step-label">Подбор<span class="extended"> товаров</span></span>
          <span v-else class="step-label">{{ label }}</span>
        </li>
      </ol>
    </section>

    <section class="invoice card" aria-label="Счёт">
      <div class="invoice-top">
        <h2><FileText :size="18" /> Счёт<span v-if="snapshot.payment !== 'unissued'"> № {{ order.invoice.number }}</span></h2>
        <span class="badge" :class="snapshot.payment">{{ paymentText[snapshot.payment] }}</span>
      </div>
      <template v-if="snapshot.totalKopecks !== null">
        <strong class="total">{{ money(snapshot.totalKopecks) }}</strong>
        <p v-if="scenario === 'matching'">За {{ snapshot.matchedCount }} позиций. После подбора последнего товара сумма может измениться.</p>
        <p v-else>За {{ snapshot.matchedCount }} позиций. В PDF указаны статусы на момент выставления счёта.</p>
        <a class="primary download" :href="invoicePath" :download="order.invoice.filename">
          <Download :size="18" /> Скачать счёт <span>PDF</span>
        </a>
      </template>
      <template v-else>
        <strong class="no-invoice">Уточняем цены</strong>
        <p>Когда поставщики подтвердят цены, здесь появятся сумма и ссылка на скачивание счёта.</p>
      </template>
    </section>
  </div>
</template>
