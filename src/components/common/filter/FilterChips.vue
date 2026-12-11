<template>
  <div
    v-if="chips.length > 0"
    ref="chipsRootRef"
    class="filter-chips"
    :class="filterChipsClassName"
  >
    <div class="filter-chips__track">
      <!-- 한 줄에 들어가는 만큼만 표시 -->
      <FilterChipItem
        v-for="chip in visibleChips"
        :key="chip.key"
        :chip="chip"
        @remove="emit('remove', $event)"
      />
    </div>

    <AppPopover
      v-if="shouldShowPopover"
      placement="bottom-start"
      trigger="click"
      :teleported="false"
      width="auto"
    >
      <div class="filter-chips__popover-list">
        <!-- 트랙에 안 들어간 나머지 칩만 더보기에서 표시 -->
        <FilterChipItem
          v-for="chip in hiddenChips"
          :key="chip.key"
          :chip="chip"
          @remove="emit('remove', $event)"
        />
      </div>

      <template #reference>
        <button type="button" class="filter-chips__more" aria-label="필터 더보기">
          <Icon name="more_horiz" :size="20" color="var(--color-neutral-gray-700)" />
        </button>
      </template>
    </AppPopover>

    <div class="filter-chips__measure" aria-hidden="true" role="presentation">
      <!-- 숨김 영역: 칩 너비 합산으로 몇 개까지 한 줄에 둘지 계산용 -->
      <FilterChipItem
        v-for="(chip, index) in chips"
        :key="chip.key"
        :ref="(instance) => setChipMeasureRef(instance, index)"
        :chip="chip"
        :interactive="false"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { AppPopover, Icon } from '@/components/app'
import type { SearchFilterChip } from '@/composables/useSearchFilter'

import FilterChipItem from './FilterChipItem.vue'

const props = defineProps<{
  chips: SearchFilterChip[]
}>()

const emit = defineEmits<{
  remove: [key: string]
}>()

const chipsRootRef = ref<HTMLElement | null>(null)
const chipMeasureRefs = ref<Array<HTMLElement | undefined>>([])
const visibleChipCount = ref(props.chips.length)
const isOverflowing = ref(false)
let resizeObserver: ResizeObserver | undefined

const shouldShowPopover = computed(() => isOverflowing.value)
const visibleChips = computed(() => props.chips.slice(0, visibleChipCount.value))
/** 트랙에 표시되는 칩은 제외하고, 넘친 칩만 더보기에 둔다 */
const hiddenChips = computed(() => props.chips.slice(visibleChipCount.value))
const filterChipsClassName = computed(() => ({
  'filter-chips--overflowing': shouldShowPopover.value,
}))

type FilterChipItemInstance = InstanceType<typeof FilterChipItem>

/** 템플릿 ref 콜백 값이 Vue에서 넓게 추론됨 (항상 FilterChipItem 인스턴스만 오진 않음) */
function isFilterChipItemInstance(value: unknown): value is FilterChipItemInstance {
  return (
    typeof value === 'object' &&
    value !== null &&
    'getRootElement' in value &&
    typeof value.getRootElement === 'function'
  )
}

function setChipMeasureRef(instance: unknown, index: number): void {
  if (!isFilterChipItemInstance(instance)) {
    return
  }
  chipMeasureRefs.value[index] = instance.getRootElement() ?? undefined
}

/** 넘침 여부 계산 */
function updateOverflowState(): void {
  const chipsRoot = chipsRootRef.value

  if (!chipsRoot) {
    isOverflowing.value = false
    visibleChipCount.value = props.chips.length
    return
  }

  // 칩 전체 너비
  const gap = 8
  const moreButtonWidth = 28
  const moreButtonGap = 8
  const chipWidths = chipMeasureRefs.value.map((chipElement) =>
    chipElement ? chipElement.getBoundingClientRect().width : 0,
  )
  const totalChipsWidth = chipWidths.reduce(
    (totalWidth, chipWidth, index) => totalWidth + chipWidth + (index > 0 ? gap : 0),
    0,
  )
  const availableWidth = chipsRoot.clientWidth

  // 칩 전체 너비가 트랙 너비보다 작거나 같으면 넘침 여부 계산 안 함
  if (totalChipsWidth <= availableWidth + 1) {
    isOverflowing.value = false
    visibleChipCount.value = props.chips.length
    return
  }

  // 더보기 버튼 너비와 간격을 제외한 가시 영역 너비
  const visibleAreaWidth = Math.max(0, availableWidth - moreButtonWidth - moreButtonGap)
  // 트랙에 표시될 칩 개수 계산
  let nextVisibleChipCount = 0
  let usedWidth = 0

  for (const chipWidth of chipWidths) {
    const nextUsedWidth = nextVisibleChipCount === 0 ? chipWidth : usedWidth + gap + chipWidth

    if (nextUsedWidth > visibleAreaWidth + 1) {
      break
    }

    usedWidth = nextUsedWidth
    nextVisibleChipCount += 1
  }

  isOverflowing.value = true
  visibleChipCount.value = nextVisibleChipCount
}

/** 필터 배열 변경 시 칩 너비 재측정 및 넘침 상태 업데이트 */
watch(
  () => props.chips,
  () => {
    chipMeasureRefs.value = []
    nextTick(updateOverflowState)
  },
  { deep: true },
)

/** 컴포넌트 마운트 시 초기 렌더링 및 리사이즈 관찰 시작 */
onMounted(() => {
  const chipsRoot = chipsRootRef.value

  if (chipsRoot) {
    resizeObserver = new ResizeObserver(updateOverflowState)
    resizeObserver.observe(chipsRoot)
  }

  nextTick(updateOverflowState)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<style scoped lang="scss">
.filter-chips {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 8px;
  min-width: 0;

  &__track {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  &__more {
    display: inline-flex;
    flex: 0 0 28px;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background-color: var(--color-neutral-gray-200);
    border: 1px solid var(--color-secondary-navy-400);
    border-radius: 8px;
    cursor: pointer;
  }

  &__measure {
    position: absolute;
    inset: 0 auto auto 0;
    display: flex;
    gap: 8px;
    height: 0;
    overflow: hidden;
    pointer-events: none;
    visibility: hidden;
  }

  &__popover-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    width: max-content;
    max-width: 320px;
    box-sizing: border-box;
  }

  .filter-chips__track {
    flex: 0 1 auto;
    flex-wrap: nowrap;
    overflow: hidden;
  }

  :deep(.filter-chips__item) {
    flex: 0 0 auto;
  }
}
</style>
