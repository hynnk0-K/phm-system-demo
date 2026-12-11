import { reactive } from 'vue'

// danger: 삭제처럼 되돌릴 수 없는 동작. 경고 아이콘과 빨간 확인 버튼으로 표시한다.
export type FeedbackTone = 'default' | 'danger'

export interface FeedbackOptions {
  title?: string
  message: string | string[]
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  tone?: FeedbackTone
}

interface FeedbackState {
  open: boolean
  title: string
  hasHeader: boolean
  lines: string[]
  confirmText: string
  cancelText: string
  showCancel: boolean
  tone: FeedbackTone
}

export const feedbackState = reactive<FeedbackState>({
  open: false,
  title: '',
  hasHeader: false,
  lines: [],
  confirmText: '확인',
  cancelText: '취소',
  showCancel: true,
  tone: 'default',
})

let _resolve: ((value: boolean) => void) | null = null

function toLines(message: string | string[]): string[] {
  return Array.isArray(message) ? message : message.split('\n')
}

function open(options: FeedbackOptions): Promise<boolean> {
  // 이미 열린 피드백이 있으면 취소로 처리한 뒤 새로
  if (_resolve) {
    _resolve(false)
    _resolve = null
  }

  feedbackState.title = options.title ?? ''
  feedbackState.hasHeader = Boolean(options.title)
  feedbackState.lines = toLines(options.message)
  feedbackState.confirmText = options.confirmText ?? '확인'
  feedbackState.cancelText = options.cancelText ?? '취소'
  feedbackState.showCancel = options.showCancel ?? true
  feedbackState.tone = options.tone ?? 'default'
  feedbackState.open = true

  return new Promise<boolean>((resolve) => {
    _resolve = resolve
  })
}

/** 피드백을 닫고 결과를 반환 */
export function closeFeedback(result: boolean): void {
  if (!feedbackState.open && !_resolve) return
  feedbackState.open = false
  if (_resolve) {
    _resolve(result)
    _resolve = null
  }
}

export const feedback = {
  /** 확인/취소 두 버튼 피드백. 확인 시 true */
  confirm: (options: FeedbackOptions) => open({ showCancel: true, ...options }),

  /** 확인 버튼만 있는 피드백. 확인 시 true */
  alert: (options: FeedbackOptions) => open({ ...options, showCancel: false }),

  /**
   * 삭제 확인. 첫 줄에 무엇을 지우는지, 둘째 줄에 되돌릴 수 없다는 안내를 붙인다. 삭제 시 true
   * @example feedback.confirmDelete('선택한 3건을 삭제하시겠습니까?')
   */
  confirmDelete: (message: string, title = '삭제') =>
    open({
      title,
      message: [message, '삭제한 데이터는 되돌릴 수 없습니다.'],
      confirmText: '삭제',
      showCancel: true,
      tone: 'danger',
    }),
}
