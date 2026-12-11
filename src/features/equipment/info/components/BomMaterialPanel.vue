<template>
  <ContentSection title="BOM/자재 목록" class="bom-material-panel">
    <template #header-right>
      <AppButton class="bom-material-panel__action-button" size="sm" variant="ghost">
        <span class="bom-material-panel__button-content">
          엑셀 다운로드
          <Icon name="download" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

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
      empty-text="BOM/자재 목록이 없습니다."
    />
  </ContentSection>
</template>

<script setup lang="ts">
import {
  type ErpEquipmentBomResponse,
  getBomByEquipmentNo,
} from '@/apis/equipments/erpEquipmentBomApi'
import { AppButton, Icon } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, sortRows, useAppTableData } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'
import { formatDate } from '@/utils/date'

import type { BomMaterialRow } from '../types'

const props = defineProps<{
  equipmentNos?: string[]
}>()

// BOM 조회 API는 비페이징이라 전체 데이터가 클라이언트에 있다.
// 정렬은 서버가 아니라 fetcher에서 전체 배열 기준으로 처리한다(sortRows).
const columns: AppTableColumn<BomMaterialRow>[] = [
  { accessorKey: 'equipmentNo', header: '설비번호', width: 108 },
  { accessorKey: 'itemName', header: '품명', width: 120 },
  { accessorKey: 'itemNo', header: '품번', width: 120 },
  { accessorKey: 'spec', header: '사양', width: 160 },
  { accessorKey: 'categoryCode', header: '범주코드', width: 96 },
  { accessorKey: 'categoryName', header: '범주명', width: 120 },
  { accessorKey: 'categoryDescription', header: '범주설명', width: 140 },
  { accessorKey: 'quantity', header: '수량', width: 80 },
  { accessorKey: 'unit', header: '기본단위', width: 96 },
  { accessorKey: 'plant', header: '플랜트', width: 96 },
  { accessorKey: 'plantName', header: '플랜트명', width: 120 },
  { accessorKey: 'storage', header: '저장창고', width: 96 },
  { accessorKey: 'storageName', header: '저장창고명', width: 120 },
  { accessorKey: 'stock', header: '실재고', width: 96 },
  { accessorKey: 'latestIssueDate', header: '최근 불출 일자', width: 128 },
]

const bomCache = new Map<string, BomMaterialRow[]>()

const { rows, total, loading, error, page, pageSize, sort } = useAppTableData<BomMaterialRow>(
  async ({ page: currentPage, pageSize: currentPageSize, sortState }) => {
    const equipmentNos = props.equipmentNos ?? []
    if (equipmentNos.length === 0) return { data: [], total: 0 }

    const missing = equipmentNos.filter((equipmentNo) => !bomCache.has(equipmentNo))
    if (missing.length > 0) {
      const lists = await callApi(
        () => Promise.all(missing.map((equipmentNo) => getBomByEquipmentNo(equipmentNo))),
        { errorToast: { text: 'BOM/자재 목록을 불러오지 못했습니다.' } },
      )
      if (lists) {
        missing.forEach((equipmentNo, index) => {
          bomCache.set(equipmentNo, lists[index].map(mapResponseToRow))
        })
      } else if (!equipmentNos.some((equipmentNo) => bomCache.has(equipmentNo))) {
        return undefined
      }
    }

    // 선택된 설비번호 순서대로 캐시된 목록을 합친 뒤, 전체 기준으로 정렬하고 페이지를 자른다.
    // (BOM API는 비페이징이라 전체 데이터가 클라이언트에 있다)
    const allRows = sortRows(
      equipmentNos.flatMap((equipmentNo) => bomCache.get(equipmentNo) ?? []),
      sortState,
    )
    const start = (currentPage - 1) * currentPageSize
    return { data: allRows.slice(start, start + currentPageSize), total: allRows.length }
  },
  { immediate: false, refreshDeps: () => [props.equipmentNos?.join(',')], refreshOnSearch: false },
)

function mapResponseToRow(item: ErpEquipmentBomResponse): BomMaterialRow {
  return {
    id: item.id ?? 0,
    equipmentNo: item.equipmentNo ?? '',
    itemName: item.materialDesc ?? '',
    itemNo: item.materialNo ?? '',
    spec: item.spec ?? '',
    categoryCode: item.componentNo ?? '',
    categoryName: item.componentDesc ?? '',
    categoryDescription: item.componentText ?? '',
    quantity: item.quantity ?? 0,
    unit: item.baseUnit ?? '',
    plant: item.plantCode ?? '',
    plantName: item.name ?? '',
    storage: item.storageLocation ?? '',
    storageName: item.storageLocationDesc ?? '',

    stock: item.actualStock ?? 0,
    latestIssueDate: formatDate(item.lastIssueDate),
  }
}
</script>

<style scoped lang="scss">
.bom-material-panel {
  flex: 1 1 0;
  min-height: 0;

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }
}
</style>
