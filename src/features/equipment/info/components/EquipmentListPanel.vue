<template>
  <ContentSection title="설비 목록" class="equipment-list-panel">
    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
      :get-row-id="(row) => row.id"
      :selected-row-ids="selectedRowIds"
      row-clickable
      empty-text="설비 목록이 없습니다."
      @row-click="handleRowClick"
    >
      <template #cell-equipmentStatus="{ row }">
        <AppChip
          :variant="row.original.equipmentStatus"
          :label="getStatusLabel(row.original.equipmentStatus)"
        />
      </template>
      <!-- 보유 시 파랑 + 클릭 가능, 미보유 시 회색 + 비활성 -->
      <template #cell-manual="{ row }">
        <AppButton
          variant="text"
          icon
          size="sm"
          aria-label="매뉴얼 보기"
          :disabled="!row.original.manual"
          @click.stop="openManual(row.original)"
        >
          <Icon
            name="picture_as_pdf"
            :size="16"
            :color="
              row.original.manual ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-400)'
            "
          />
        </AppButton>
      </template>
      <template #cell-image="{ row }">
        <AppButton
          variant="text"
          icon
          size="sm"
          aria-label="설비사진 보기"
          :disabled="!row.original.image"
          @click.stop="openImageViewer(row.original)"
        >
          <Icon
            name="photo_library"
            :size="16"
            :color="
              row.original.image ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-400)'
            "
          />
        </AppButton>
      </template>
    </AppTable>
  </ContentSection>

  <EquipmentImageViewerModal
    v-model="imageModalOpen"
    :equipment-id="viewerTarget?.id"
    :equipment-name="viewerTarget?.name"
  />

  <PdfViewerModal
    v-model="manualModalOpen"
    :items="manuals"
    :subtitle="viewerTarget?.name"
    :preview="previewManual"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { type EquipmentResponse, getEquipmentInfoList } from '@/apis/equipments/equipmentApi'
import {
  type EquipmentManualResponse,
  fetchEquipmentManualPreview,
  getEquipmentManualList,
} from '@/apis/equipments/equipmentManualApi'
import { AppButton, AppChip, Icon } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { type PdfViewerItem, PdfViewerModal } from '@/components/common/pdf'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { toIdsParam } from '@/utils/convert'
import { formatDate } from '@/utils/date'

import type { EquipmentInfoFilterKey, EquipmentListRow } from '../types'
import EquipmentImageViewerModal from './EquipmentImageViewerModal.vue'

const props = defineProps<{
  appliedFilters: Record<EquipmentInfoFilterKey, string>
}>()

const emit = defineEmits<{
  select: [equipments: { id: number; equipmentNo: string }[]]
}>()

// 설비상태(HealthStatus 코드) → 표시 라벨
const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { localizedName, localizedNameField } = useLocalizedName()

const selectedEquipments = ref<{ id: number; equipmentNo: string }[]>([])
const selectedRowIds = computed(() => selectedEquipments.value.map((equipment) => equipment.id))

const viewerTarget = ref<{ id: number; name: string }>()
const imageModalOpen = ref(false)
const manualModalOpen = ref(false)
const manuals = ref<EquipmentManualResponse[]>([])
// 마지막으로 매뉴얼 목록을 불러온 설비 id — 같은 설비 재오픈 시 목록 재요청을 건너뛴다.
const loadedManualEquipmentId = ref<number>()

// 행 필드명은 백엔드 EquipmentResponse 필드명과 맞춰 두어 accessorKey가 곧 정렬 필드가 된다.
// 표시용 파생 컬럼(설비명)만 sortField로 정렬 필드를 따로 지정한다.
// 컬럼 목록·순서·헤더·너비는 시스템 > 설비 관리(EquipmentSection) 테이블과 맞춘다.
const columns = computed<AppTableColumn<EquipmentListRow>[]>(() => [
  { accessorKey: 'mainlineName', header: '메인라인', width: 150 },
  { accessorKey: 'sublineName', header: '설비', width: 150 },
  { accessorKey: 'stationName', header: '호기명', width: 150 },
  { accessorKey: 'unitName', header: '유닛', width: 110 },
  {
    accessorKey: 'equipmentName',
    header: '설비명',
    width: 140,
    sortField: localizedNameField('name'),
  },
  { accessorKey: 'description', header: '설명', width: 160 },
  { id: 'equipmentNo', accessorKey: 'equipmentNo', header: '설비번호', width: 110 },
  { accessorKey: 'equipmentCode', header: '설비유형', width: 110 },
  { accessorKey: 'erpAcquisitionDate', header: '취득일', width: 110 },
  { accessorKey: 'erpAcquisitionAmt', header: '취득가액', width: 120 },
  { accessorKey: 'erpCurrencyCd', header: '단위', width: 70 },
  {
    id: 'equipmentStatus',
    accessorKey: 'equipmentStatus',
    header: '설비상태',
    width: 100,
    enableSorting: false,
  },
  { id: 'image', accessorKey: 'image', header: '설비이미지', width: 80, enableSorting: false },
  { id: 'manual', accessorKey: 'manual', header: '매뉴얼', width: 100, enableSorting: false },
])

const { rows, total, loading, error, page, pageSize, sort } = useAppTableData<EquipmentListRow>(
  async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
    const f = props.appliedFilters
    const result = await callApi(
      () =>
        getEquipmentInfoList({
          page: currentPage - 1,
          size: currentPageSize,
          sort,
          shopIds: toIdsParam(f.shop),
          mainlineIds: toIdsParam(f.mainLine),
          sublineIds: toIdsParam(f.subLine),
          stationIds: toIdsParam(f.station),
        }),
      { errorToast: { text: '설비 목록을 불러오지 못했습니다.' } },
    )
    if (!result) return

    return {
      data: result.data.map(mapResponseToRow),
      total: result.total,
    }
  },
  // 기본은 최신순(등록 일시 내림차순). 등록 일시는 표 컬럼이 아니라 헤더 정렬 표시는 없다.
  { initialSort: [{ field: 'createdAt', order: 'desc' }] },
)

function mapResponseToRow(item: EquipmentResponse): EquipmentListRow {
  return {
    id: item.id ?? 0,
    mainlineName: item.mainlineName ?? '',
    sublineName: item.sublineName ?? '',
    stationName: item.stationName ?? '',
    unitName: item.unitName ?? '',
    equipmentName: localizedName({ nameKo: item.nameKo, nameEn: item.nameEn }),
    description: item.description ?? '',
    equipmentNo: item.equipmentNo ?? '',
    equipmentCode: item.equipmentCode ?? '',
    erpAcquisitionDate: formatDate(item.erpAcquisitionDate),
    erpAcquisitionAmt:
      item.erpAcquisitionAmt != null ? item.erpAcquisitionAmt.toLocaleString() : '',
    erpCurrencyCd: item.erpCurrencyCd ?? '',
    equipmentStatus: normalizeHealthStatus(item.status),
    manual: item.isManual === true,
    image: item.isImage === true,
  }
}

function handleRowClick(row: EquipmentListRow): void {
  if (!row.equipmentNo) return

  // 다중 선택: 누른 행을 선택 목록에 추가하고, 이미 선택된 행을 다시 누르면 목록에서 뺀다.
  const isSelected = selectedEquipments.value.some((equipment) => equipment.id === row.id)
  selectedEquipments.value = isSelected
    ? selectedEquipments.value.filter((equipment) => equipment.id !== row.id)
    : [...selectedEquipments.value, { id: row.id, equipmentNo: row.equipmentNo }]

  emit('select', selectedEquipments.value)
}

function openImageViewer(row: EquipmentListRow): void {
  viewerTarget.value = { id: row.id, name: row.equipmentName }
  imageModalOpen.value = true
}

async function openManual(row: EquipmentListRow): Promise<void> {
  viewerTarget.value = { id: row.id, name: row.equipmentName }

  // 같은 설비를 다시 열면 매뉴얼 목록 재요청 없이 기존 목록을 재사용
  if (row.id === loadedManualEquipmentId.value && manuals.value.length > 0) {
    manualModalOpen.value = true
    return
  }

  const list = await callApi(() => getEquipmentManualList(row.id), {
    errorToast: { text: '매뉴얼 목록을 불러오지 못했습니다.' },
  })
  if (!list || list.length === 0) return

  manuals.value = list
  loadedManualEquipmentId.value = row.id
  manualModalOpen.value = true
}

async function previewManual(item: PdfViewerItem): Promise<Blob | undefined> {
  const target = viewerTarget.value
  if (!target) return undefined

  return fetchEquipmentManualPreview(target.id, item.id)
}

function clearSelection(): void {
  selectedEquipments.value = []
  emit('select', selectedEquipments.value)
}

defineExpose({ clearSelection })
</script>

<style scoped lang="scss">
.equipment-list-panel {
  flex: 1 1 0;
  min-height: 0;
}
</style>
