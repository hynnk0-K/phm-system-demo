<template>
  <AppModal
    :model-value="modelValue"
    title="트리 설정"
    width="470px"
    cancel-label="취소"
    confirm-label="저장"
    :loading="saving"
    @open="resetForm"
    @confirm="save"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tree-settings-modal">
      <FormField label="상위트리" full>
        <AppTreeSelect
          v-model="parentSelectValue"
          :data="treeSelectNodes"
          node-key="id"
          label-key="name"
          placeholder="입력 및 선택"
          full-width
        />
      </FormField>

      <FormField label="트리타입" full required>
        <AppSelect
          v-model="form.nodeType"
          :options="nodeTypeOptions"
          :error="errors.nodeType"
          size="sm"
          placeholder="선택"
          full-width
        />
      </FormField>

      <FormField label="트리코드" full>
        <AppInput v-model="form.code" size="sm" placeholder="입력" full-width />
      </FormField>

      <FormField label="트리명" full required>
        <AppInput
          v-model="form.name"
          :error="errors.name"
          error-message=""
          size="sm"
          placeholder="입력"
          full-width
        />
      </FormField>

      <FormField label="정렬순서" full>
        <AppInput v-model="form.sortOrder" size="sm" type="number" full-width />
      </FormField>

      <FormField label="사용여부" full align="center">
        <AppSwitch v-model="form.isUse" aria-label="트리 사용여부" show-labels />
      </FormField>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'

import {
  createMapNode,
  type MapNodeRequest,
  type MapNodeTreeItem,
  updateMapNode,
} from '@/apis/mapNodes/mapNodeApi'
import { AppInput, AppModal, AppSelect, AppSwitch, AppTreeSelect } from '@/components/app'
import type { AppTreeSelectNode } from '@/components/app/AppTreeSelect.vue'
import { FormField } from '@/components/common/form'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { callApi } from '@/utils/api/callApi'

// AppTreeSelect는 string|number 키만 받으므로 "없음" 옵션용 센티넬 키를 둔다.
const NO_PARENT = 'none'
type ParentSelectValue = number | typeof NO_PARENT

interface TreeSettingsForm {
  parentId: number | undefined
  nodeType: string | number | undefined
  code: string
  name: string
  sortOrder: string
  isUse: boolean
}

interface TreeSelectNode extends AppTreeSelectNode {
  id: ParentSelectValue
  name: string
  children?: TreeSelectNode[]
}

const props = defineProps<{
  modelValue: boolean
  tree: MapNodeTreeItem[]
  // 편집 대상 노드. null/undefined면 신규 등록 모드.
  node?: MapNodeTreeItem | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const { options: nodeTypeOptions } = useCodeOptions('MAP_NODE_TYPE')

const saving = ref(false)
const form = reactive<TreeSettingsForm>({
  parentId: undefined,
  nodeType: undefined,
  code: '',
  name: '',
  sortOrder: '0',
  isUse: true,
})
// 필수값 에러 — 저장 시도 후에만 노출, 값 채워지면 watch가 자동 해제.
const errors = reactive({ nodeType: false, name: false })

// const isEditMode = computed(() => Boolean(props.node))
// const modalTitle = computed(() => (isEditMode.value ? '트리 수정' : '트리 등록'))

const parentSelectValue = computed<ParentSelectValue>({
  get: () => form.parentId ?? NO_PARENT,
  set: (value) => {
    form.parentId = typeof value === 'number' ? value : undefined
  },
})

const treeSelectNodes = computed<TreeSelectNode[]>(() => [
  { id: NO_PARENT, name: '없음' },
  ...props.tree.flatMap((node) => (node.children ?? []).map(toTreeSelectNode)),
])

watch(
  () => form.nodeType,
  (value) => {
    if (value) errors.nodeType = false
  },
)
watch(
  () => form.name,
  (value) => {
    if (value.trim()) errors.name = false
  },
)

function resetForm(): void {
  errors.nodeType = false
  errors.name = false

  const node = props.node
  form.parentId = node?.parentId ?? undefined
  form.nodeType = node?.nodeType ?? undefined
  form.code = node?.code ?? ''
  form.name = node?.name ?? ''
  form.sortOrder = node?.sortOrder !== undefined ? String(node.sortOrder) : '0'
  form.isUse = node?.isUse ?? true
}

function toTreeSelectNode(node: MapNodeTreeItem): TreeSelectNode {
  return {
    id: node.id,
    name: node.name,
    children: node.children?.map(toTreeSelectNode),
  }
}

async function save(): Promise<void> {
  errors.nodeType = !form.nodeType
  errors.name = form.name.trim().length === 0
  if (errors.nodeType || errors.name) return

  const sortOrder = Number(form.sortOrder)
  const payload: MapNodeRequest & { code?: string } = {
    parentId: form.parentId,
    nodeType: typeof form.nodeType === 'string' ? form.nodeType : undefined,
    code: form.code.trim(),
    name: form.name.trim(),
    sortOrder: Number.isNaN(sortOrder) ? 0 : sortOrder,
    status: 'normal',
    isUse: form.isUse,
  }

  const editingNode = props.node
  const result = await callApi(
    async () => {
      if (editingNode) {
        await updateMapNode(editingNode.id, payload)
      } else {
        await createMapNode(payload)
      }
      return true
    },
    {
      loading: saving,
      successToast: { text: '저장되었습니다.' },
      errorToast: { text: '트리 설정을 저장하지 못했습니다.' },
    },
  )

  if (result === undefined) return

  emit('saved')
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.tree-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
</style>
