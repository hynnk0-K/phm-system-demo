<template>
  <article class="alarm-card">
    <header class="alarm-card__header">
      <div class="alarm-card__title">
        <AppBadge :variant="alarm.level" :label="alarm.levelLabel" />
        <Typography
          as="span"
          variant="body-xs-r"
          color="var(--color-neutral-gray-800)"
          line-height="1"
          nowrap
        >
          {{ alarm.shopName }}
        </Typography>
      </div>

      <div class="alarm-card__actions">
        <AppButton
          variant="ghost"
          icon
          :width="24"
          aria-label="알람 이력 보기"
          @click="goToAlarmHistory"
        >
          <Icon name="mail" :size="16" color="var(--color-primary-500)" />
        </AppButton>
        <AppButton variant="ghost" icon :width="24" aria-label="알람 확인 처리" @click="onCheck">
          <Icon name="check" :size="16" color="var(--color-primary-500)" />
        </AppButton>
      </div>
    </header>

    <div class="alarm-card__body">
      <div class="alarm-card__summary">
        <div class="alarm-card__location">
          <Typography
            as="span"
            variant="body-xs-r"
            color="var(--color-neutral-gray-800)"
            line-height="1"
            nowrap
          >
            {{ alarm.processName }}
          </Typography>
          <span class="alarm-card__dot" aria-hidden="true" />
          <Typography
            as="span"
            variant="body-xs-r"
            color="var(--color-neutral-gray-800)"
            line-height="1"
            ellipsis
          >
            {{ alarm.stationName }}
          </Typography>
        </div>
      </div>

      <div class="alarm-card__meta">
        <Typography
          as="span"
          variant="body-xs-m"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          {{ alarm.elapsedText }}
        </Typography>
        <Typography
          as="span"
          variant="body-xs-r"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          연발생횟수 : {{ alarm.repeatCount }}
        </Typography>
      </div>
    </div>

    <ul class="alarm-card__equipments">
      <li
        v-for="equipment in alarm.equipments"
        :key="equipment.id"
        class="alarm-card__equipment-group"
      >
        <AppButton
          class="alarm-card__equipment-toggle"
          variant="text"
          :aria-expanded="isExpanded(equipment.id)"
          @click="toggleEquipment(equipment.id)"
        >
          <Icon
            :name="isExpanded(equipment.id) ? 'arrow_drop_down' : 'arrow_right'"
            :size="16"
            color="var(--color-neutral-gray-300)"
          />
          <Typography
            as="strong"
            variant="body-xs-m"
            color="var(--color-neutral-black)"
            line-height="1"
            ellipsis
          >
            {{ equipment.name }}
          </Typography>
        </AppButton>

        <!-- 토글 바로 아래에 해당 설비 센서 테이블이 펼쳐진다 -->
        <AppCollapseTransition
          class="alarm-card__equipment-collapse"
          :visible="isExpanded(equipment.id)"
        >
          <SensorTable
            :alarms="equipment.alarms"
            @confirm-alarm="(alarmId) => emit('confirm-alarm', alarmId)"
          />
        </AppCollapseTransition>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { confirmAlarmByStation } from '@/apis/alarms/alarmsApi'
import { AppBadge, AppButton, AppCollapseTransition, Icon, Typography } from '@/components/app'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { feedback } from '@/utils/feedback'
import { buildRouteQuery } from '@/utils/routeQuery'

import type { PmiAlarm } from '../types'
import SensorTable from './SensorTable.vue'

const props = defineProps<{
  alarm: PmiAlarm
}>()

const emit = defineEmits<{
  'confirm-alarm': [alarmId: number]
  'confirm-station': [stationNodeId: number]
  navigate: []
}>()

const router = useRouter()

const expandedEquipmentIds = ref<Set<number>>(new Set())

// 메일 아이콘: 해당 노드 체인(샵~스테이션)을 필터에 실어 알람 이력 화면으로 이동
function goToAlarmHistory(): void {
  const { shopNodeId, mainLineNodeId, subLineNodeId, id, oldestIssuedAt } = props.alarm
  const query = buildRouteQuery({
    shop: shopNodeId,
    mainLine: mainLineNodeId,
    subLine: subLineNodeId,
    station: id,
    // 기간 시작을 그 발생 일시로
    periodStart: oldestIssuedAt ? formatDateTimeWithSeconds(oldestIssuedAt) : undefined,
  })

  router.push({ name: 'equipment-alarm-history', query })
  emit('navigate')
}

function isExpanded(equipmentId: number): boolean {
  return expandedEquipmentIds.value.has(equipmentId)
}

function toggleEquipment(equipmentId: number): void {
  const next = new Set(expandedEquipmentIds.value)
  if (next.has(equipmentId)) {
    next.delete(equipmentId)
  } else {
    next.add(equipmentId)
  }
  expandedEquipmentIds.value = next
}

async function onCheck(): Promise<void> {
  const confirmed = await feedback.confirm({
    title: '컨펌 확인',
    message: '해당 내용을 컨펌하시겠습니까?',
  })

  if (!confirmed) return

  const result = await callApi(() => confirmAlarmByStation(props.alarm.id).then(() => true), {
    successToast: { text: '알람을 확인 처리했습니다.' },
  })
  if (!result) return

  emit('confirm-station', props.alarm.id)
}
</script>

<style scoped lang="scss">
.alarm-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 8px;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-200);
  border-radius: 6px;

  &__header,
  &__body {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  &__header {
    align-items: center;
  }

  &__body {
    align-items: flex-start;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 16px;
  }

  &__location {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    padding-left: 4px;
  }

  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-800);
    border-radius: 50%;
  }

  &__meta {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
  }

  &__summary {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  &__equipments {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__equipment-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__equipment-toggle {
    align-self: flex-start;
    max-width: 100%;
  }

  &__equipment-collapse {
    width: 100%;
  }
}
</style>
