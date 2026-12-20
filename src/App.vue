<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2, ChevronDown, Printer } from '@lucide/vue'
import { getOrder, order, type Scenario } from './order'
import { money } from './format'
import ScenarioPicker from './components/ScenarioPicker.vue'
import Modal from './components/Modal.vue'
import CopyButton from './components/CopyButton.vue'
import OrderOverview from './components/OrderOverview.vue'
import OrderItems from './components/OrderItems.vue'

const scenario = ref<Scenario>('matching')
const snapshot = computed(() => getOrder(scenario.value))
const modal = ref<'payer' | 'approval' | null>(null)
const lines = ref<InstanceType<typeof OrderItems>>()
const { payer } = order

function approve() {
  if (scenario.value === 'review') scenario.value = 'approved'
  modal.value = null
}

function printOrder() {
  window.print()
}
</script>

<template>
  <header class="masthead">
    <div class="wrap bar">
      <div class="brand"><img src="/mark.svg" width="36" height="36" alt="">Складно</div>
      <span class="division">Кабинет покупателя</span>
      <button class="company" @click="modal = 'payer'" aria-haspopup="dialog">
        <span class="avatar"><Building2 :size="19" /></span>
        <span class="company-name">{{ payer.name }}</span>
        <span class="company-short">Реквизиты</span>
        <ChevronDown :size="16" />
      </button>
    </div>
  </header>

  <main class="wrap">
    <div class="heading">
      <div class="title">
        <h1>Заявка №&thinsp;{{ order.number }}</h1>
        <CopyButton :value="order.number" label="Скопировать номер заявки" />
      </div>
      <div class="tools">
        <button class="secondary print" aria-label="Печать заявки" title="Распечатать заявку" @click="printOrder">
          <Printer :size="17" /> <span>Печать</span>
        </button>
        <ScenarioPicker :current="scenario" @select="scenario = $event" />
      </div>
    </div>
    <p class="print-only">{{ payer.name }}, ИНН {{ payer.inn }}, КПП {{ payer.kpp }}, {{ payer.address }}, {{ payer.email }}</p>
    <OrderOverview :scenario="scenario" :snapshot="snapshot"
      @show-unmatched="lines?.showUnmatched()" @approve="modal = 'approval'" />
    <OrderItems ref="lines" :key="scenario" :snapshot="snapshot" />
  </main>

  <footer class="wrap footer">
    <span>Учебная заявка. Счёт не предназначен для оплаты.</span>
    <button class="text-btn" @click="modal = 'payer'">Реквизиты плательщика</button>
  </footer>

  <Modal v-if="modal === 'payer'" title="Реквизиты плательщика" @close="modal = null">
    <div class="identity"><Building2 :size="19" /> {{ payer.name }}</div>
    <dl>
      <div><dt>ИНН</dt><dd>{{ payer.inn }}<CopyButton :value="payer.inn" label="Скопировать ИНН" /></dd></div>
      <div><dt>КПП</dt><dd>{{ payer.kpp }}<CopyButton :value="payer.kpp" label="Скопировать КПП" /></dd></div>
      <div><dt>Адрес</dt><dd>{{ payer.address }}</dd></div>
      <div><dt>Эл. почта</dt><dd>{{ payer.email }}<CopyButton :value="payer.email" label="Скопировать почту" /></dd></div>
    </dl>
    <p class="hint">{{ payer.note }}</p>
  </Modal>

  <Modal v-if="modal === 'approval' && snapshot.totalKopecks !== null"
    title="Согласовать предложение?" @close="modal = null">
    <p>В предложение входят {{ snapshot.matchedCount }} позиций на {{ money(snapshot.totalKopecks) }}.
      {{ snapshot.items.find(item => item.status === 'unavailable')?.clientName }} не входит в эту сумму.</p>
    <p class="hint">Это демо. Подтверждение изменит статус на экране. Деньги не спишутся, поставщик не получит уведомление.</p>
    <div class="actions">
      <button class="secondary" @click="modal = null">Вернуться</button>
      <button class="primary" @click="approve">Подтвердить</button>
    </div>
  </Modal>
</template>
