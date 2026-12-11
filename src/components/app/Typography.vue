<template>
  <component
    :is="componentTag"
    class="typography"
    :class="[
      `typography--${variant}`,
      {
        'typography--ellipsis': ellipsis,
        'typography--nowrap': nowrap,
        'typography--link': link,
        'typography--button': componentTag === 'button',
      },
    ]"
    :style="resolvedStyle"
    :type="componentType"
  >
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type TypographyVariant =
  | 'body-lg-b'
  | 'body-lg-sb'
  | 'body-lg-m'
  | 'body-lg-r'
  | 'body-md-b'
  | 'body-md-sb'
  | 'body-md-m'
  | 'body-md-r'
  | 'body-sm-b'
  | 'body-sm-sb'
  | 'body-sm-m'
  | 'body-sm-r'
  | 'body-xs-b'
  | 'body-xs-m'
  | 'body-xs-r'
  | 'title-lg'
  | 'title-md'
  | 'title-sm'
  | 'headline-lg'
  | 'headline-md'
  | 'headline-sm'
  | 'display-lg'
  | 'display-md'
  | 'display-sm'
  | 'label-lg-b'
  | 'label-lg-sb'
  | 'label-lg-m'
  | 'label-lg-r'
  | 'label-md-b'
  | 'label-md-sb'
  | 'label-md-m'
  | 'label-md-r'
  | 'label-sm-b'
  | 'label-sm-r'

type TypographyTag =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'div'
  | 'dt'
  | 'dd'
  | 'label'
  | 'strong'
  | 'button'
  | 'a'

type TypographyButtonType = 'button' | 'submit' | 'reset'

const props = withDefaults(
  defineProps<{
    variant: TypographyVariant
    as?: TypographyTag
    color?: string
    lineHeight?: number | string
    ellipsis?: boolean
    nowrap?: boolean
    link?: boolean
    buttonType?: TypographyButtonType
  }>(),
  {
    as: undefined,
    color: undefined,
    lineHeight: undefined,
    ellipsis: false,
    nowrap: false,
    link: false,
    buttonType: 'button',
  },
)

const defaultTagByVariant: Record<TypographyVariant, TypographyTag> = {
  'body-lg-b': 'p',
  'body-lg-sb': 'p',
  'body-lg-m': 'p',
  'body-lg-r': 'p',
  'body-md-b': 'p',
  'body-md-sb': 'p',
  'body-md-m': 'p',
  'body-md-r': 'p',
  'body-sm-b': 'p',
  'body-sm-sb': 'p',
  'body-sm-m': 'p',
  'body-sm-r': 'p',
  'body-xs-b': 'p',
  'body-xs-m': 'p',
  'body-xs-r': 'p',
  'title-lg': 'h3',
  'title-md': 'h4',
  'title-sm': 'h5',
  'headline-lg': 'h2',
  'headline-md': 'h3',
  'headline-sm': 'h4',
  'display-lg': 'h1',
  'display-md': 'h1',
  'display-sm': 'h2',
  'label-lg-b': 'span',
  'label-lg-sb': 'span',
  'label-lg-m': 'span',
  'label-lg-r': 'span',
  'label-md-b': 'span',
  'label-md-sb': 'span',
  'label-md-m': 'span',
  'label-md-r': 'span',
  'label-sm-b': 'span',
  'label-sm-r': 'span',
}

const componentTag = computed(
  () => props.as ?? (props.link ? 'button' : defaultTagByVariant[props.variant]),
)
const componentType = computed(() =>
  componentTag.value === 'button' ? props.buttonType : undefined,
)

const resolvedStyle = computed(() => {
  if (!props.color && props.lineHeight === undefined) {
    return undefined
  }

  return {
    color: props.color,
    lineHeight:
      props.lineHeight === undefined
        ? undefined
        : typeof props.lineHeight === 'number'
          ? `${props.lineHeight}px`
          : props.lineHeight,
  }
})
</script>

<style scoped lang="scss">
.typography {
  margin: 0;
  color: var(--color-neutral-gray-800);

  &--ellipsis {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &--nowrap {
    white-space: nowrap;
  }

  &--link {
    display: inline-flex;
    width: fit-content;
    max-width: 100%;
    text-decoration-line: underline;
    text-decoration-style: solid;
    text-underline-position: from-font;
    cursor: pointer;
  }

  &--button {
    padding: 0;
    text-align: inherit;
    background: transparent;
    border: 0;
  }
}

@each $token-name, $token-value in $typography {
  .typography--#{$token-name} {
    @include typography($token-name);
  }
}
</style>
