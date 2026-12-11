<template>
  <main
    class="main-container"
    :class="{ 'main-container--fit': fit }"
    :style="{
      '--main-container-min-height': `${props.minHeight}px`,
      '--main-container-min-width': `${props.minWidth}px`,
    }"
  >
    <div class="main-container__scroll">
      <div class="main-container__content">
        <slot />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
/**
 * minHeight: 콘텐츠 최소 높이(px). 영역이 더 짧으면 바깥/내부 스크롤로 접근
 * minWidth: 콘텐츠 최소 너비(px). 영역이 더 좁으면 가로 스크롤 노출
 * 둘 다 화면별 override 가능 (라우트 meta)
 */
const props = withDefaults(
  defineProps<{ fit?: boolean; minHeight?: number; minWidth?: number }>(),
  {
    fit: false,
    minHeight: 400,
    minWidth: 800,
  },
)
</script>

<style scoped lang="scss">
.main-container {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  min-width: 0;
  width: 100%;
  overflow: hidden;

  // fit: 콘텐츠 높이를 영역에 맞춰 고정
  &--fit &__content {
    height: 100%;
    min-height: var(--main-container-min-height);
  }

  &__scroll {
    flex: 1 1 auto;
    min-height: 0;
    height: 100%;
    min-width: 0;
    overflow: auto;
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: 16px;
    // non-fit: 최소 영역 높이를 채우되, min-height 보다 작아지지 않게 floor 적용
    min-height: max(100%, var(--main-container-min-height));
    // 영역이 좁아져도 min-width 보다 작아지지 않게 floor 적용 (좁으면 가로 스크롤)
    min-width: max(100%, var(--main-container-min-width));
  }
}
</style>
