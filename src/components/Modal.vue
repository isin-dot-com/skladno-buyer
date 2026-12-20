<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { X } from '@lucide/vue'

defineProps<{ title: string }>()
defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" aria-labelledby="modal-heading" @click.self="dialog?.close()" @close="$emit('close')">
    <div class="modal">
      <header>
        <h2 id="modal-heading">{{ title }}</h2>
        <button type="button" class="icon" aria-label="Закрыть" autofocus @click="dialog?.close()">
          <X :size="21" />
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
