// PHM 챗봇 API. BE 프록시(A안) 경유로 호출한다.
// FE → POST /api/v1/chatbot/stream → PHM BE가 X-API-Key 붙여 챗봇 서버(/api/copilot/stream)로 SSE 중계.
// SSE(POST)라 EventSource(GET 전용)를 못 쓰고 fetch + ReadableStream으로 직접 파싱한다.
// 세션(목록/이력/삭제/이름변경/매핑)은 PHM BE가 로그인 사용자 기준으로 관리한다. (BE 스펙 확정 시 응답 형태 조정)

import { axiosInstance } from '@/apis/axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL

// PHM 공통 응답 래퍼 { status, code, data }
interface ApiResponse<T> {
  data?: T
}

export interface ChatStreamRequest {
  message: string
  sessionId?: string
  images?: string[] // base64
  model?: 'gemini' | 'claude'
}

export interface ChatSource {
  title?: string
  url?: string
}

export interface ChatFinalData {
  sessionId: string
  response: string
  images: string[]
  sources: ChatSource[]
  suggestions: string[]
}

export interface ChatStreamHandlers {
  onStep?: (step: string, message: string) => void
  onToken?: (token: string) => void
  onFinal?: (data: ChatFinalData) => void
  onError?: (message: string) => void
}

interface RawChatEvent {
  type?: string
  step?: string
  message?: string
  session_id?: string
  response?: string
  images?: string[]
  sources?: ChatSource[]
  suggestions?: string[]
}

function dispatch(evt: RawChatEvent, handlers: ChatStreamHandlers): void {
  if (evt.type === 'final') {
    handlers.onFinal?.({
      sessionId: evt.session_id ?? '',
      response: evt.response ?? '',
      images: evt.images ?? [],
      sources: evt.sources ?? [],
      suggestions: evt.suggestions ?? [],
    })
    return
  }
  if (evt.type === 'error') {
    handlers.onError?.(evt.message ?? '오류가 발생했습니다.')
    return
  }
  if (evt.step === 'token') {
    handlers.onToken?.(evt.message ?? '')
    return
  }
  if (evt.step) {
    handlers.onStep?.(evt.step, evt.message ?? '')
  }
}

// 스트리밍 챗봇 (BE 프록시 → SSE)
export async function streamChat(
  req: ChatStreamRequest,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${API_BASE}/chatbot/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    signal,
    body: JSON.stringify({
      message: req.message,
      session_id: req.sessionId,
      images: req.images ?? [],
      model: req.model ?? 'gemini',
    }),
  })

  if (!res.ok || !res.body) {
    handlers.onError?.(`요청에 실패했습니다. (${res.status})`)
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const chunks = buffer.split('\n\n')
    buffer = chunks.pop() ?? ''

    for (const chunk of chunks) {
      const dataLine = chunk.split('\n').find((line) => line.startsWith('data:'))
      if (!dataLine) continue

      const raw = dataLine.slice(5).trim()
      if (!raw) continue

      try {
        dispatch(JSON.parse(raw) as RawChatEvent, handlers)
      } catch {
        // 파싱 불가한 라인은 무시 (하트비트/부분 청크 등)
      }
    }
  }
}

// ── 세션 관리 (PHM BE, 로그인 사용자 기준) ─────────────────────

export interface ChatSession {
  sessionId: string
  title: string
  createdAt?: string
  updatedAt?: string
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant'
  content: string
  images?: string[]
  sources?: ChatSource[]
}

interface RawSession {
  session_id?: string
  title?: string
  created_at?: string
  updated_at?: string
}

function toChatSession(raw: RawSession): ChatSession {
  return {
    sessionId: raw.session_id ?? '',
    title: raw.title ?? '',
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  }
}

// 내 세션 목록 (PHM BE가 emp_no로 필터 + 챗봇 title/date 병합)
export async function getChatSessions(): Promise<ChatSession[]> {
  const { data } = await axiosInstance.get<ApiResponse<RawSession[]>>('/chatbot/sessions')
  return (data.data ?? []).map(toChatSession)
}

// 세션 대화 이력
export async function getChatHistory(sessionId: string): Promise<ChatHistoryMessage[]> {
  const { data } = await axiosInstance.get<ApiResponse<{ messages?: ChatHistoryMessage[] }>>(
    '/chatbot/history',
    { params: { session_id: sessionId } },
  )
  return data.data?.messages ?? []
}

// 신규 세션 매핑 등록 (최초 응답에서 session_id 확보 직후)
export async function registerChatSession(sessionId: string): Promise<void> {
  await axiosInstance.post('/chatbot/sessions', { sessionId })
}

// 세션 이름 변경 (PHM BE가 chatbot_session.title 갱신)
export async function renameChatSession(sessionId: string, title: string): Promise<void> {
  await axiosInstance.put(`/chatbot/sessions/${sessionId}`, { title })
}

// 세션 삭제 (챗봇 서버 + PHM BE 매핑 동시 삭제)
export async function deleteChatSession(sessionId: string): Promise<void> {
  await axiosInstance.delete(`/chatbot/sessions/${sessionId}`)
}
