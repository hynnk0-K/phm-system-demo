<template>
  <div class="history-page">
    <ContentSurface class="history-page__panel">
      <AppTabs v-model="activeTab" :items="tabItems" variant="boxed" class="history-page__tabs">
        <template #pm-transfer>
          <PmTransferTable />
        </template>

        <template #alarm-off>
          <AlarmOffTable />
        </template>

        <template #access>
          <AccessTable />
        </template>

        <template #bulk-edit>
          <BulkEditTable />
        </template>

        <template #sensor-change>
          <SensorChangeTable />
        </template>

        <template #user-audit>
          <UserAuditTable />
        </template>

        <template #alarm>
          <AlarmTable />
        </template>

        <template #map-node>
          <MapNodeTable />
        </template>

        <template #alarm-confirm>
          <AlarmConfirmTable />
        </template>
      </AppTabs>
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { provide, ref } from 'vue'

import { AppTabs } from '@/components/app'
import { ContentSurface } from '@/components/common/layout'

import AccessTable from './access/AccessTable.vue'
import AlarmTable from './alarm/AlarmTable.vue'
import AlarmConfirmTable from './alarm-confirm/AlarmConfirmTable.vue'
import AlarmOffTable from './alarm-off/AlarmOffTable.vue'
import BulkEditTable from './bulk-edit/BulkEditTable.vue'
import MapNodeTable from './map-node/MapNodeTable.vue'
import PmTransferTable from './pm-transfer/PmTransferTable.vue'
import SensorChangeTable from './sensor-change/SensorChangeTable.vue'
import { historyActiveTabKey, type HistoryTabItem, type HistoryTabName } from './types'
import UserAuditTable from './user-audit/UserAuditTable.vue'

const tabItems: HistoryTabItem[] = [
  { label: 'PM전송 이력', name: 'pm-transfer' },
  { label: '알람OFF 이력', name: 'alarm-off' },
  { label: '접속 이력', name: 'access' },
  { label: '벌크 수정 이력', name: 'bulk-edit' },
  { label: '센서 변경 이력', name: 'sensor-change' },
  { label: '사용자 감사 이력', name: 'user-audit' },
  { label: '알람 이력', name: 'alarm' },
  { label: '맵 노드 이력', name: 'map-node' },
  { label: '알람 확인 이력', name: 'alarm-confirm' },
]

const activeTab = ref<HistoryTabName>('pm-transfer')

// 각 탭이 자기가 활성일 때만 PageHeaderContent로 필터를 등록하도록 공유
provide(historyActiveTabKey, activeTab)
</script>

<style scoped lang="scss">
.history-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__panel {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  &__tabs {
    flex: 1 1 auto;
    min-height: 0;
    padding: 16px 16px 0;
  }
}
</style>
