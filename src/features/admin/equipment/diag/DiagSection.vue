<template>
  <ContentSection title="진단타입 목록" class="diag-section">
    <template #header-right>
      <AppButton
        class="diag-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!equipmentId"
        @click="() => addRow()"
      >
        <span class="diag-section__button-content">
          추가
          <Icon name="add" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="diag-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        <span class="diag-section__button-content">
          삭제
          <Icon name="delete" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="diag-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleSave"
      >
        <span class="diag-section__button-content">
          저장
          <Icon name="save" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
      selectable
      row-clickable
      editable
      edit-status
      :get-row-id="(row) => row.id"
      :selected-row-ids="selectedDiagId ? [selectedDiagId] : []"
      @row-click="handleRowClick"
    >
      <template v-if="!equipmentId" #empty>설비를 선택해 주세요.</template>

      <template #cell-typeCode="{ row }">
        {{ diagDataTypeLabel(row.original.typeCode) }}
      </template>

      <template #cell-measurementLocation="{ row }">
        {{ row.original.measurementLocation }}
      </template>

      <template #cell-dataTypeCode="{ row }">
        {{ diagDataTypeLabel(row.original.dataTypeCode) }}
      </template>

      <template #edit-cell-nameKo="{ row }">
        <AppInput
          :model-value="row.original.nameKo"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'nameKo', value)"
        />
      </template>

      <template #cell-interfaceName="{ row }">
        {{ getSystemDisplayText(row.original) }}
      </template>

      <template #edit-cell-interfaceName="{ row }">
        <Typography
          class="diag-section__system-link"
          variant="label-md-r"
          color="var(--color-primary-500)"
          line-height="16px"
          ellipsis
          link
          @click.stop="openSystemConnectionModal(row.original)"
        >
          {{ getSystemDisplayText(row.original) || '선택' }}
        </Typography>
      </template>

      <template #edit-cell-typeCode="{ row }">
        <AppSelect
          :model-value="row.original.typeCode"
          :options="diagTypeOptions()"
          size="sm"
          full-width
          placeholder="선택"
          :error="hasFieldError(row.original, 'typeCode')"
          @update:model-value="(value) => handleDiagTypeChange(row.original, toSelectText(value))"
        />
      </template>

      <template #edit-cell-dataTypeCode="{ row }">
        <AppSelect
          :model-value="row.original.dataTypeCode"
          :options="dataTypeOptions([row.original.typeCode])"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="
            (value) => updateField(row.original, 'dataTypeCode', toSelectText(value))
          "
        />
      </template>

      <template #cell-typeAttribute="{ row }">
        {{ typeAttributeLabel(row.original.typeAttribute) }}
      </template>

      <template #edit-cell-typeAttribute="{ row }">
        <AppSelect
          :model-value="row.original.typeAttribute"
          :options="typeAttributeOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="
            (value) => updateField(row.original, 'typeAttribute', toSelectText(value))
          "
        />
      </template>
    </AppTable>

    <VmSystemConnectionModal
      v-model="isVmModalOpen"
      :selected-interface-id="systemConnectionTargetRow?.interfaceId"
      :selected-interface-name="systemConnectionTargetRow?.interfaceName"
      :selected-reference-id="systemConnectionTargetRow?.referenceId"
      @select="handleVmSelect"
      @closed="systemConnectionTargetRow = undefined"
    />

    <PlcSystemConnectionModal
      v-model="isPlcModalOpen"
      :selected-reference-id="systemConnectionTargetRow?.referenceId"
      @select="handlePlcSelect"
      @closed="systemConnectionTargetRow = undefined"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  createEquipmentDiag,
  deleteEquipmentDiags,
  type EquipmentDiagRequest,
  type EquipmentDiagResponse,
  getEquipmentDiagList,
  updateEquipmentDiag,
} from '@/apis/equipments/equipmentDiagApi'
import { getSkfNodeData } from '@/apis/skf/skfApi'
import { AppButton, AppInput, AppSelect, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { callApi } from '@/utils/api/callApi'
import { optionalText } from '@/utils/convert'

import PlcSystemConnectionModal from './system-connection/PlcSystemConnectionModal.vue'
import type {
  VmSystemChild,
  VmSystemSelection,
} from './system-connection/useVmSystemConnectionTree'
import VmSystemConnectionModal from './system-connection/VmSystemConnectionModal.vue'

interface EquipmentDiagRow extends AppTableEditableRow {
  typeCode: string
  measurementLocation: string
  dataTypeCode: string
  nameKo: string
  nameEn: string
  interfaceName: string
  typeAttribute: string
  code: string
  interfaceId: number | undefined
  referenceId: string
  secondaryAttribute: string
  isUse: boolean
  // (VM 전용) 선택된 설비 하위 잎(센서 채널) 목록. 저장 시 children으로 전송.
  children: VmSystemChild[]
}

const VM_DIAG_TYPE = 'VM'
const PLC_DIAG_TYPES = new Set(['DULM', 'ECM'])

function isVmDiagType(typeCode: string): boolean {
  return typeCode.toUpperCase() === VM_DIAG_TYPE
}

function isPlcDiagType(typeCode: string): boolean {
  return PLC_DIAG_TYPES.has(typeCode.toUpperCase())
}

// PLC 진단타입은 referenceId(PLC IP)를, VM 등 그 외는 interfaceName을 시스템명 컬럼에 표시
function getSystemDisplayText(row: EquipmentDiagRow): string {
  if (isPlcDiagType(row.typeCode)) {
    return row.referenceId
  }
  return row.interfaceName
}

const props = defineProps<{
  equipmentId?: number
  selectedDiagId?: number
}>()

// 선택된 진단타입. 하단 센서 목록 조회 기준(equipmentDiagId/diagTypeCode/typeAttribute) 전달용.
export interface DiagSelection {
  id: number
  phmId: string
  diagTypeCode: string
  typeAttribute: string
}

const emit = defineEmits<{
  select: [diag: DiagSelection | undefined]
}>()

const tableRef = useTemplateRef<AppTableRef<EquipmentDiagRow>>('tableRef')
const isVmModalOpen = ref(false)
const isPlcModalOpen = ref(false)
const systemConnectionTargetRow = ref<EquipmentDiagRow>()

const { diagTypeOptions, dataTypeOptions, getLabel: diagDataTypeLabel } = useDiagDataTypeOptions()
const { options: typeAttributeOptions, getLabel: typeAttributeLabel } =
  useCodeOptions('TYPE_ATTRIBUTE')

function toSelectText(value: string | number | undefined): string {
  return value == null ? '' : String(value)
}

const columns: AppTableColumn<EquipmentDiagRow>[] = [
  { id: 'code', accessorKey: 'code', header: 'PHM ID', width: 120 },
  { id: 'typeCode', accessorKey: 'typeCode', header: '진단타입', width: 110 },
  {
    id: 'measurementLocation',
    accessorKey: 'measurementLocation',
    header: '측정 위치',
    width: 120,
    enableSorting: false,
  },
  { id: 'dataTypeCode', accessorKey: 'dataTypeCode', header: '데이터타입', width: 110 },
  { id: 'nameKo', accessorKey: 'nameKo', header: '진단명', width: 140 },
  // PLC는 referenceId, VM은 SKF 노드명으로 대체 표시돼 서버 정렬 대상 필드가 없다.
  {
    id: 'interfaceName',
    accessorKey: 'interfaceName',
    header: '시스템명',
    width: 140,
    enableSorting: false,
  },
  { id: 'typeAttribute', accessorKey: 'typeAttribute', header: '타입속성', width: 110 },
]

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentDiagRow>(
    async ({ page, pageSize, sort }) => {
      if (!props.equipmentId) {
        return { data: [], total: 0 }
      }

      const result = await callApi(
        () =>
          getEquipmentDiagList({
            page: page - 1,
            size: pageSize,
            sort: sort ?? ['id,asc'],
            equipmentId: props.equipmentId,
          }),
        {
          errorToast: { text: '설비진단 목록을 불러오지 못했습니다.' },
        },
      )
      if (!result) return

      const data = await Promise.all(result.data.map(mapResponseToRowWithSkfNodeName))
      return { data, total: result.total }
    },
    {
      refreshDeps: () => [props.equipmentId],
    },
  )

function mapResponseToRow(item: EquipmentDiagResponse): EquipmentDiagRow {
  return {
    id: item.id ?? 0,
    typeCode: item.typeCode ?? '',
    measurementLocation: item.measurementLocation ?? '',
    dataTypeCode: item.dataTypeCode ?? '',
    nameKo: item.nameKo ?? '',
    nameEn: item.nameEn ?? '',
    interfaceName: item.interfaceName ?? '',
    typeAttribute: item.typeAttribute ?? '',
    code: item.code ?? '',
    interfaceId: item.interfaceId,
    referenceId: item.referenceParentId ?? '',
    secondaryAttribute: item.secondaryAttribute ?? '',
    isUse: item.isUse ?? true,
    // 응답에는 children이 없음. VM 시스템연결 모달에서 설비를 (재)선택할 때 채워진다.
    children: [],
  }
}

// 진단 목록 응답을 row로 변환하면서 VM이면 SKF 노드명으로 interfaceName을 덮어쓴다.
// VM이 아니거나 SKF 조회가 실패하면 원본 interfaceName을 그대로 유지.
async function mapResponseToRowWithSkfNodeName(
  item: EquipmentDiagResponse,
): Promise<EquipmentDiagRow> {
  const row = mapResponseToRow(item)
  const nodeName = await fetchVmNodeName(row)
  if (nodeName === undefined) {
    return row
  }

  return {
    ...row,
    interfaceName: nodeName,
  }
}

// 같은 (interfaceId, referenceId)는 마운트 동안 한 번만 호출
const vmNodeNameCache = new Map<string, Promise<string | undefined>>()

// VM 행이면 SKF에 노드명을 묻고, 그 외엔 undefined를 반환해 호출자가 원본 값을 쓰게 한다.
// 같은 key가 이미 in-flight 또는 완료돼 있으면 캐시된 Promise를 재사용.
async function fetchVmNodeName(row: EquipmentDiagRow): Promise<string | undefined> {
  if (!isVmDiagType(row.typeCode)) return undefined
  if (row.interfaceId === undefined || row.referenceId.trim() === '') return undefined

  const cacheKey = `${row.interfaceId}|${row.referenceId}`
  let promise = vmNodeNameCache.get(cacheKey)
  if (!promise) {
    promise = requestSkfNodeName(row.referenceId, row.interfaceId)
    vmNodeNameCache.set(cacheKey, promise)
  }
  return promise
}

// SKF /node-data 호출 래퍼. 응답 없으면 undefined(원본 유지 신호), 있으면 NodeName(없으면 '').
async function requestSkfNodeName(
  referenceId: string,
  interfaceId: number,
): Promise<string | undefined> {
  const nodeData = await callApi(() => getSkfNodeData(referenceId, String(interfaceId)), {
    errorToast: false,
  })
  if (!nodeData) return undefined
  return nodeData[0]?.NodeName ?? ''
}

const { hasCheckedRows, updateField, addRow, deleteCheckedRows, saveCheckedRows, hasFieldError } =
  useAppTableEditing<EquipmentDiagRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => mapResponseToRow({ id: 0 }),
  })

// 진단타입 변경 시 하위 데이터타입은 초기화 (캐스케이드)
function handleDiagTypeChange(row: EquipmentDiagRow, value: string): void {
  updateField(row, 'typeCode', value)
  updateField(row, 'dataTypeCode', '')
}

function toEquipmentDiagRequest(row: EquipmentDiagRow): EquipmentDiagRequest {
  return {
    equipmentId: props.equipmentId,
    code: optionalText(row.code),
    diagTypeCode: optionalText(row.typeCode),
    dataTypeCode: optionalText(row.dataTypeCode),
    nameKo: optionalText(row.nameKo),
    nameEn: optionalText(row.nameEn),
    interfaceId: row.interfaceId,
    referenceParentId: optionalText(row.referenceId),
    typeAttribute: optionalText(row.typeAttribute),
    secondaryAttribute: optionalText(row.secondaryAttribute),
    isUse: row.isUse,
    // (VM 전용) 선택된 설비 하위 잎(센서 채널) 목록. 없으면 생략.
    children: row.children.length > 0 ? row.children : undefined,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({ request: (ids) => deleteEquipmentDiags(ids) })
}

async function handleSave(): Promise<void> {
  if (!props.equipmentId) return

  await saveCheckedRows({
    requiredFields: ['typeCode'],
    toPayload: (row) => toEquipmentDiagRequest(row),
    create: (payload) => createEquipmentDiag(payload),
    update: (id, payload) => updateEquipmentDiag(id, payload),
  })
}

// 행 클릭 시 해당 진단타입을 선택해 하단 센서 목록 조회 기준으로 전달(미저장 행 제외).
function handleRowClick(row: EquipmentDiagRow): void {
  if (row.id <= 0) return
  emit('select', {
    id: row.id,
    phmId: row.code,
    diagTypeCode: row.typeCode,
    typeAttribute: row.typeAttribute,
  })
}

// VM : interfaceName 선택, PLC(DULM/ECM) : referenceId(PLC IP) 입력을 위한 모달 오픈
function openSystemConnectionModal(row: EquipmentDiagRow): void {
  if (isVmDiagType(row.typeCode)) {
    systemConnectionTargetRow.value = row
    isVmModalOpen.value = true
  } else if (isPlcDiagType(row.typeCode)) {
    systemConnectionTargetRow.value = row
    isPlcModalOpen.value = true
  }
}

function handleVmSelect(system: VmSystemSelection): void {
  const row = systemConnectionTargetRow.value

  if (row) {
    updateField(row, 'interfaceName', system.nodeName)
    updateField(row, 'interfaceId', system.interfaceId)
    updateField(row, 'referenceId', system.referenceId)
    updateField(row, 'children', system.children)
  }

  systemConnectionTargetRow.value = undefined
}

function handlePlcSelect(referenceId: string): void {
  const row = systemConnectionTargetRow.value

  if (row) {
    updateField(row, 'referenceId', referenceId)
  }

  systemConnectionTargetRow.value = undefined
}
</script>

<style scoped lang="scss">
.diag-section {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }

  &__system-link {
    vertical-align: middle;
  }
}
</style>
