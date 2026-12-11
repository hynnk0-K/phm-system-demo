<template>
  <section
    class="equipment-process-group-panel"
    :class="{ 'equipment-process-group-panel--expanded': process.expanded }"
  >
    <button
      type="button"
      class="equipment-process-group-panel__header"
      :aria-expanded="process.expanded"
      @click="emit('toggle-process', process.id)"
    >
      <Icon
        :name="process.expanded ? 'arrow_drop_down' : 'arrow_right'"
        :size="16"
        color="var(--color-neutral-gray-700)"
      />
      <Typography
        as="span"
        variant="body-xs-b"
        color="var(--color-neutral-gray-700)"
        line-height="1"
        nowrap
      >
        {{ process.name }}
      </Typography>
    </button>

    <AppCollapseTransition
      class="equipment-process-group-panel__collapse"
      :visible="process.expanded"
    >
      <div class="equipment-process-group-panel__body">
        <article
          v-for="equipment in process.equipments"
          :key="equipment.id"
          class="equipment-process-group-panel__equipment"
        >
          <Typography
            v-if="equipment.code"
            class="equipment-process-group-panel__equipment-code"
            variant="body-xs-r"
            color="var(--color-neutral-gray-800)"
            line-height="1"
            nowrap
          >
            {{ equipment.code }}
          </Typography>

          <button
            type="button"
            class="equipment-process-group-panel__equipment-header"
            :aria-expanded="equipment.expanded"
            @click="emit('toggle-equipment', process.id, equipment.id)"
          >
            <span class="equipment-process-group-panel__equipment-title">
              <Icon
                :name="equipment.expanded ? 'arrow_drop_down' : 'arrow_right'"
                :size="16"
                color="var(--color-neutral-gray-300)"
              />
              <Typography
                as="span"
                variant="body-xs-m"
                color="var(--color-neutral-black)"
                line-height="1"
                ellipsis
              >
                {{ equipment.name }}
              </Typography>
            </span>

            <AppBadge :label="getLabel(equipment.status)" :variant="equipment.status" />
          </button>

          <AppCollapseTransition
            class="equipment-process-group-panel__sensor-collapse"
            :visible="equipment.expanded && equipment.sensors.length > 0"
          >
            <EquipmentSensorTable :sensors="equipment.sensors" />
          </AppCollapseTransition>
        </article>
      </div>
    </AppCollapseTransition>
  </section>
</template>

<script setup lang="ts">
import { AppBadge, AppCollapseTransition, Icon, Typography } from '@/components/app'
import { useCodeOptions } from '@/composables/useCodeOptions'

import EquipmentSensorTable from './EquipmentSensorTable.vue'
import type { EquipmentProcessGroupData } from './types'

defineProps<{
  process: EquipmentProcessGroupData
}>()

const emit = defineEmits<{
  'toggle-process': [processId: number]
  'toggle-equipment': [processId: number, equipmentId: number]
}>()

const { getLabel } = useCodeOptions('HEALTH_STATUS')
</script>

<style scoped lang="scss">
.equipment-process-group-panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 6px;
  overflow: hidden;

  & + & {
    margin-top: 8px;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 8px;
    width: 100%;
    min-height: 28px;
    padding: 6px 8px;
    background-color: var(--color-primary-100);
    border: 0;
    text-align: left;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
    border-top: 1px solid var(--color-neutral-gray-300);
  }

  &__collapse,
  &__sensor-collapse {
    width: 100%;
  }

  &__equipment {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  &__equipment-code {
    padding: 4px;
  }

  &__equipment-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 18px;
    padding: 0;
    background: transparent;
    border: 0;
  }

  &__equipment-title {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
}
</style>
