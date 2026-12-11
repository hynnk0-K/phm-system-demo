import { computed, ref } from 'vue'

import {
  type ChatSession,
  type ChatSource,
  deleteChatSession,
  getChatHistory,
  getChatSessions,
  registerChatSession,
  renameChatSession,
  streamChat,
} from '@/apis/chatbot/chatbotApi'
import { callApi } from '@/utils/api/callApi'

export interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  content: string
  status: 'streaming' | 'done' | 'error'
  step?: string // 스트리밍 중 툴 상태 메시지 (문서 검색 중 등)
  sources?: ChatSource[]
  suggestions?: string[]
}

const DEFAULT_TITLE = '새 대화'

let messageSeq = 0
function nextId(): string {
  messageSeq += 1
  return `msg-${messageSeq}`
}

// AI 챗봇 대화 상태 + 전송/스트리밍 + 세션(목록/이력/삭제/이름변경) 처리.
export function useAiChatbot() {
  const messages = ref<ChatMessage[]>([])
  const sessions = ref<ChatSession[]>([])
  const activeSessionId = ref<string>()
  const sending = ref(false)
  const sessionsLoading = ref(false)
  let controller: AbortController | undefined

  // 헤더에 표시할 현재 대화 제목
  const currentTitle = computed(() => {
    const active = sessions.value.find((session) => session.sessionId === activeSessionId.value)
    return active?.title || DEFAULT_TITLE
  })

  // 내 세션 목록 조회
  async function loadSessions(): Promise<void> {
    sessionsLoading.value = true
    const result = await callApi(() => getChatSessions(), {
      errorToast: { text: '대화 목록을 불러오지 못했습니다.' },
    })
    sessionsLoading.value = false
    sessions.value = result ?? []
  }

  // 세션 선택 → 이력 로드
  async function selectSession(sessionId: string): Promise<void> {
    const history = await callApi(() => getChatHistory(sessionId), {
      errorToast: { text: '대화 내용을 불러오지 못했습니다.' },
    })
    if (!history) return

    activeSessionId.value = sessionId
    messages.value = history.map((item) => ({
      id: nextId(),
      role: item.role === 'assistant' ? 'bot' : 'user',
      content: item.content,
      status: 'done',
      sources: item.sources,
    }))
  }

  // 새 대화 시작 (로컬 초기화)
  function startNew(): void {
    controller?.abort()
    messages.value = []
    activeSessionId.value = undefined
    sending.value = false
  }

  async function sendMessage(text: string): Promise<void> {
    const message = text.trim()
    if (!message || sending.value) {
      return
    }

    const isNewSession = !activeSessionId.value

    messages.value.push({ id: nextId(), role: 'user', content: message, status: 'done' })
    const bot = ref<ChatMessage>({ id: nextId(), role: 'bot', content: '', status: 'streaming' })
    messages.value.push(bot.value)

    sending.value = true
    controller = new AbortController()

    try {
      await streamChat(
        { message, sessionId: activeSessionId.value },
        {
          onStep: (_step, stepMessage) => {
            bot.value.step = stepMessage
          },
          onToken: (token) => {
            bot.value.content += token
            bot.value.step = undefined
          },
          onFinal: (final) => {
            if (final.sessionId) activeSessionId.value = final.sessionId
            if (final.response) bot.value.content = final.response
            bot.value.sources = final.sources
            bot.value.suggestions = final.suggestions
            bot.value.step = undefined
            bot.value.status = 'done'

            // 신규 세션이면 매핑 등록 후 목록 갱신
            if (isNewSession && final.sessionId) {
              void registerAndReload(final.sessionId)
            }
          },
          onError: (errorMessage) => {
            bot.value.content = errorMessage || '오류가 발생했습니다.'
            bot.value.step = undefined
            bot.value.status = 'error'
          },
        },
        controller.signal,
      )
    } catch (error) {
      console.error(error)
      if (bot.value.status === 'streaming') {
        bot.value.content = bot.value.content || '응답을 받지 못했습니다.'
        bot.value.status = 'error'
      }
    } finally {
      if (bot.value.status === 'streaming') {
        bot.value.status = 'done'
      }
      sending.value = false
    }
  }

  // 신규 세션 매핑 등록 + 목록 재조회. 매핑 실패해도 대화는 유지된다.
  async function registerAndReload(sessionId: string): Promise<void> {
    await callApi(() => registerChatSession(sessionId), { errorToast: false })
    await loadSessions()
  }

  async function rename(sessionId: string, title: string): Promise<void> {
    const name = title.trim()
    if (!name) return

    const ok = await callApi(() => renameChatSession(sessionId, name).then(() => true), {
      successToast: { text: '대화 이름을 변경했습니다.' },
      errorToast: { text: '이름 변경에 실패했습니다.' },
    })
    if (ok) await loadSessions()
  }

  async function remove(sessionId: string): Promise<void> {
    const ok = await callApi(() => deleteChatSession(sessionId).then(() => true), {
      successToast: { text: '대화를 삭제했습니다.' },
      errorToast: { text: '삭제에 실패했습니다.' },
    })
    if (!ok) return

    sessions.value = sessions.value.filter((session) => session.sessionId !== sessionId)
    if (activeSessionId.value === sessionId) startNew()
  }

  return {
    messages,
    sessions,
    activeSessionId,
    sending,
    sessionsLoading,
    currentTitle,
    loadSessions,
    selectSession,
    startNew,
    sendMessage,
    rename,
    remove,
  }
}
