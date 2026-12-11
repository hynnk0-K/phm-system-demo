import { computed, reactive, type Ref, watch } from 'vue'

import { callApi } from '@/utils/api/callApi'
import { feedback } from '@/utils/feedback'
import { toast } from '@/utils/toast'

import { type AppTableEditableRow, type AppTableEditStatus, EDIT_STATUS_FIELD } from './types'
import type { DataTableRowId } from './utils'

type MaybePromise<T> = T | Promise<T>

interface DeleteCheckedRowsParams<TData> {
  rowIds: DataTableRowId[]
  rows: TData[]
}

interface AppTableDeleteOptions<TData> {
  onDelete?: (params: DeleteCheckedRowsParams<TData>) => MaybePromise<boolean | void>
}

interface DeleteCheckedRowsOptions<TData> extends AppTableDeleteOptions<TData> {
  refresh?: boolean
  request?: (ids: number[]) => Promise<void>
  deleteSuccessText?: string
}

interface SaveCheckedRowsOptions<TData, TPayload> {
  // 행 → 요청 페이로드. undefined를 반환하면 그 행은 저장 대상에서 제외(검증 실패 등).
  toPayload: (row: TData) => TPayload | undefined
  create: (payload: TPayload) => Promise<void>
  update: (id: number, payload: TPayload) => Promise<void>
  requiredFields?: (keyof TData & string)[]
  successText?: string
  refresh?: boolean
}

export interface AppTableRef<TData> {
  hasCheckedRows: boolean
  getCheckedRows: () => TData[]
  deleteCheckedRows: (options?: AppTableDeleteOptions<TData>) => Promise<boolean>
  isRowEditing: (row: TData) => boolean
  markRowChangedAndActivateEdit: (row: TData) => void
  resetRowState: () => void
}

interface UseAppTableEditingOptions<TData extends AppTableEditableRow> {
  tableRef: Readonly<Ref<AppTableRef<TData> | null>>
  rows: Ref<TData[]>
  total?: Ref<number>
  refresh?: () => MaybePromise<void>
  createRow: () => Partial<TData>
  createRowId?: () => DataTableRowId
  onRowChange?: (row: TData) => void
}

let temporaryRowId = 0

function createTemporaryRowId(): DataTableRowId {
  temporaryRowId -= 1

  return temporaryRowId
}

export function useAppTableEditing<TData extends AppTableEditableRow>({
  tableRef,
  rows,
  total,
  refresh,
  createRow,
  createRowId = createTemporaryRowId,
  onRowChange,
}: UseAppTableEditingOptions<TData>) {
  const hasCheckedRows = computed(() => tableRef.value?.hasCheckedRows ?? false)

  // 필수값 미입력 셀 추적: rowId → 에러 필드명 집합
  const fieldErrors = reactive(new Map<unknown, Set<unknown>>())

  function setFieldError(rowId: unknown, field: unknown): void {
    const set = fieldErrors.get(rowId) ?? new Set<unknown>()
    set.add(field)
    fieldErrors.set(rowId, set)
  }

  function clearFieldError(rowId: unknown, field: unknown): void {
    const set = fieldErrors.get(rowId)
    if (!set) return
    set.delete(field)
    if (!set.size) fieldErrors.delete(rowId)
  }

  function clearAllFieldErrors(): void {
    fieldErrors.clear()
  }

  // 셀(AppInput/AppSelect)의 :error 바인딩
  function hasFieldError(row: TData, field: keyof TData & string): boolean {
    return fieldErrors.get(row.id)?.has(field) ?? false
  }

  // 행 목록이 바뀌면(재조회·삭제 등) 현재 행에 없는 rowId의 에러만 정리
  watch(rows, () => {
    const liveIds = new Set<unknown>(rows.value.map((row) => row.id))
    for (const rowId of [...fieldErrors.keys()]) {
      if (!liveIds.has(rowId)) fieldErrors.delete(rowId)
    }
  })

  // 추가된 행은 createRow가 status 키를 넣지 않아도 무조건 status를 추가
  function setEditStatus(row: TData, status: AppTableEditStatus): void {
    const editableRow: AppTableEditableRow = row
    editableRow[EDIT_STATUS_FIELD] = status
  }

  function isEditing(row: TData): boolean {
    return tableRef.value?.isRowEditing(row) ?? false
  }

  // 셀 입력값을 기존 필드 값 타입에 맞춰 보정한다.
  // AppSelect는 clear 시 undefined, 숫자 옵션은 number를 emit
  function normalizeFieldValue<V>(current: V, next: unknown): V {
    if (typeof current === 'string') {
      return (next == null ? '' : String(next)) as V
    }
    return next as V
  }

  function updateField<K extends keyof TData>(
    row: TData,
    field: K,
    value: TData[K] | string | number | null | undefined,
  ): void {
    row[field] = normalizeFieldValue(row[field], value)
    // 값을 채우면 해당 셀 에러 해제
    clearFieldError(row.id, field)
    onRowChange?.(row)
    tableRef.value?.markRowChangedAndActivateEdit(row)
  }

  function addRow(rowOverrides: Partial<TData> = {}): TData {
    const createdRow = createRow()
    const row = {
      ...createdRow,
      ...rowOverrides,
      id: createRowId(),
    } as TData

    setEditStatus(row, 'added')
    rows.value = [row, ...rows.value]

    if (total) {
      total.value += 1
    }

    tableRef.value?.markRowChangedAndActivateEdit(row)

    return row
  }

  async function deleteCheckedRows(
    options: DeleteCheckedRowsOptions<TData> = {},
  ): Promise<boolean> {
    const { request, deleteSuccessText, onDelete } = options

    // 저장된 행(양수 id)을 지울 때는 되돌릴 수 없으므로 먼저 확인받는다. 새 행만이면 바로 지운다.
    const savedCount = getCheckedRows().filter((row) => row.id > 0).length
    if (savedCount > 0) {
      const confirmed = await feedback.confirmDelete(`선택한 ${savedCount}건을 삭제하시겠습니까?`)
      if (!confirmed) return false
    }

    const resolvedOnDelete = request
      ? async ({ rowIds }: DeleteCheckedRowsParams<TData>) => {
          const ids = rowIds.filter((id): id is number => typeof id === 'number' && id > 0)

          // 새 행(임시 음수 id)만 체크된 경우: 요청 없이 로컬 제거만 진행
          if (!ids.length) {
            return true
          }

          const result = await callApi(
            async () => {
              await request(ids)
              return true
            },
            { successToast: { text: deleteSuccessText ?? '삭제되었습니다.' } },
          )

          return result ?? false
        }
      : onDelete

    const isDeleted =
      (await tableRef.value?.deleteCheckedRows({ onDelete: resolvedOnDelete })) ?? false

    if (isDeleted && options.refresh !== false) {
      await refresh?.()
    }

    return isDeleted
  }

  // 체크된 행 중 status가 'added'/'edited'인 것만 골라 toPayload로 변환하고 added는 create, 그 외는 update를 호출
  async function saveCheckedRows<TPayload>(
    options: SaveCheckedRowsOptions<TData, TPayload>,
  ): Promise<boolean> {
    const { toPayload, create, update, requiredFields, successText } = options

    const candidates = getCheckedRows().filter((row) => {
      const status = row[EDIT_STATUS_FIELD]
      return status === 'added' || status === 'edited'
    })

    // 필수값 검증
    clearAllFieldErrors()
    if (requiredFields?.length) {
      let invalid = false
      for (const row of candidates) {
        for (const field of requiredFields) {
          const value = row[field]
          if (value == null || (typeof value === 'string' && value.trim() === '')) {
            setFieldError(row.id, field)
            invalid = true
          }
        }
      }
      if (invalid) {
        toast.error('필수 항목을 입력해 주세요.')
        return false
      }
    }

    const jobs = candidates
      .map((row) => {
        const payload = toPayload(row)
        if (payload === undefined) return null

        return {
          row,
          payload,
          isNew: row[EDIT_STATUS_FIELD] === 'added',
          id: row.id,
        }
      })
      .filter((job): job is NonNullable<typeof job> => job !== null)

    if (!jobs.length) {
      return false
    }

    // 기존 데이터를 고친 행이 있으면 덮어쓰기 전에 확인받는다. 새로 추가한 행만이면 바로 저장한다.
    const overwriteCount = jobs.filter((job) => !job.isNew).length
    if (overwriteCount > 0) {
      const confirmed = await feedback.confirm({
        title: '저장',
        message: [`기존 데이터 ${overwriteCount}건을 덮어씁니다.`, '저장하시겠습니까?'],
        confirmText: '저장',
      })
      if (!confirmed) return false
    }

    // TODO: 저장 성공/실패 로직 테스트 해봐야함
    // 트랜잭션이 없으므로 행별로 처리하고 한 행이 실패해도 나머지는 계속 진행한다.
    // 성공 행은 'none'으로 표시해 재시도 시 재저장/added 중복을 막고,
    // 실패 행은 status를 그대로 둬 dirty 상태로 목록에 남긴다(입력 보존 + 어느 행인지 식별).
    let savedCount = 0
    let failedCount = 0
    for (const job of jobs) {
      try {
        if (job.isNew) {
          await create(job.payload)
        } else {
          await update(job.id, job.payload)
        }
        setEditStatus(job.row, 'none')
        savedCount += 1
      } catch {
        failedCount += 1
      }
    }

    if (failedCount === 0) {
      toast.success(successText ?? '저장되었습니다.')
      if (options.refresh !== false) {
        await refresh?.()
      }
      return true
    }

    // 일부/전부 실패: 실패 행을 날리지 않도록 refresh하지 않는다.
    // (성공 행은 이미 'none'이라 재조회 없이도 재시도 중복 위험 없음)
    if (savedCount > 0) {
      toast.error(`${savedCount}건 저장, ${failedCount}건 실패. 실패 건은 다시 시도해 주세요.`)
    } else {
      toast.error('저장하지 못했습니다.')
    }

    return false
  }

  function getCheckedRows(): TData[] {
    return tableRef.value?.getCheckedRows() ?? []
  }

  function resetRowState(): void {
    clearAllFieldErrors()
    tableRef.value?.resetRowState()
  }

  return {
    hasCheckedRows,
    isEditing,
    updateField,
    addRow,
    deleteCheckedRows,
    saveCheckedRows,
    getCheckedRows,
    hasFieldError,
    resetRowState,
  }
}
