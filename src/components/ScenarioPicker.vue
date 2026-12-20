<script setup lang="ts">
import { ref } from 'vue'
import { Check, ChevronDown, SlidersHorizontal } from '@lucide/vue'
import type { Scenario } from '../order'

defineProps<{ current: Scenario }>()
const emit = defineEmits<{ select: [scenario: Scenario] }>()
const scenarios: Record<Scenario, string> = {
  received: 'Заявка принята',
  matching: 'Подбор товаров',
  review: 'Нужно согласование',
  approved: 'Согласовано, ждём оплату',
  paid: 'Счёт оплачен',
}
const panel = ref<HTMLElement>()

function choose(scenario: Scenario) {
  panel.value?.hidePopover()
  emit('select', scenario)
}
</script>

<template>
  <div class="picker">
    <button class="secondary" popovertarget="scenarios" aria-controls="scenarios">
      <SlidersHorizontal :size="16" /> Сценарии демо <ChevronDown :size="15" />
    </button>
    <section ref="panel" id="scenarios" popover aria-label="Сценарии демо">
      <p>Выберите состояние заявки</p>
      <button v-for="(label, scenario) in scenarios" :key="scenario"
        :aria-pressed="current === scenario" @click="choose(scenario)">
        <span>{{ label }} <small v-if="scenario === 'matching'">Исходные данные</small></span>
        <Check v-if="scenario === current" :size="18" />
      </button>
      <p>Изменения видны только на этом устройстве. После перезагрузки откроется исходная заявка.</p>
    </section>
  </div>
</template>
