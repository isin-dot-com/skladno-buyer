<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { Check, Copy } from '@lucide/vue'

const props = defineProps<{ label: string; value: string }>()
const message = ref('')
let timer: ReturnType<typeof setTimeout>
async function copy() {
  try {
    await navigator.clipboard.writeText(props.value)
    message.value = 'Скопировано'
  } catch {
    message.value = 'Выделите и скопируйте текст вручную'
  }
  clearTimeout(timer)
  timer = setTimeout(() => { message.value = '' }, 2300)
}
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <span class="copy">
    <button class="icon" :aria-label="label" :title="label" @click="copy">
      <Check v-if="message === 'Скопировано'" :size="18" />
      <Copy v-else :size="17" />
    </button>
    <span role="status" class="feedback">{{ message }}</span>
  </span>
</template>
