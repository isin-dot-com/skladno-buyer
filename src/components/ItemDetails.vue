<script setup lang="ts">
import { money, productImage } from '../format'
import type { Item } from '../order'
import Modal from './Modal.vue'
import CopyButton from './CopyButton.vue'

defineProps<{ item: Item }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <Modal :title="'Позиция № ' + item.id" @close="$emit('close')">
    <div class="line-summary">
      <p class="caption">Ваша заявка</p>
      <p>{{ item.clientName }}, {{ item.quantity }} {{ item.unit }}</p>
    </div>
    <template v-if="item.status === 'matched'">
      <div class="product">
        <img :src="productImage(item.id)" width="104" height="104" alt="">
        <div>
          <p class="caption">Предложение поставщика</p>
          <strong>{{ item.supplierName }}</strong>
          <p class="sku">{{ item.supplierSku }}<CopyButton :value="item.supplierSku" label="Скопировать артикул" /></p>
        </div>
      </div>
      <dl>
        <div><dt>Количество</dt><dd>{{ item.quantity }} {{ item.unit }}</dd></div>
        <div><dt>Цена за единицу</dt><dd>{{ money(item.unitPriceKopecks) }}</dd></div>
        <div><dt>Отгрузка</dt><dd>{{ item.shippingEta }}</dd></div>
        <div><dt>Сумма</dt><dd><strong>{{ money(item.lineTotalKopecks) }}</strong></dd></div>
      </dl>
      <p class="hint">Изображение схематичное. Сверяйте характеристики по названию и артикулу.</p>
    </template>
    <p v-else-if="item.status === 'pending'">Подбираем товар. Цена и срок отгрузки пока неизвестны. В сумму счёта эта позиция не входит.</p>
    <p v-else>Товара нет у поставщика. Мы оставили его в вашей заявке, чтобы вы могли сверить состав. В счёт он не входит.</p>
  </Modal>
</template>
