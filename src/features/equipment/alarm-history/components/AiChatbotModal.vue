<template>
  <Teleport to="body">
    <aside v-if="modelValue" class="ai-chatbot-panel" aria-label="AI Chatbot">
      <div class="ai-chatbot-panel__surface">
        <header class="ai-chatbot-modal__header">
          <button
            type="button"
            class="ai-chatbot-modal__icon-btn"
            aria-label="대화 목록"
            @click="toggleSessionList"
          >
            <Icon name="menu" :size="24" color="var(--color-neutral-black)" />
          </button>
          <Typography
            variant="body-md-sb"
            color="var(--color-neutral-black)"
            line-height="1"
            nowrap
            class="ai-chatbot-modal__title"
          >
            {{ currentTitle }}
          </Typography>
          <AppButton variant="line" size="md" tone="primary" @click="handleNew">새 문의</AppButton>
        </header>

        <!-- 대화 목록 사이드바 (헤더 햄버거로 토글) -->
        <div v-if="sessionListOpen" class="ai-chatbot-modal__sessions">
          <div class="ai-chatbot-modal__sessions-head">
            <Typography variant="body-md-sb" color="var(--color-neutral-black)" line-height="1">
              대화 목록
            </Typography>
            <button
              type="button"
              class="ai-chatbot-modal__icon-btn"
              aria-label="닫기"
              @click="sessionListOpen = false"
            >
              <Icon name="close" :size="20" color="var(--color-neutral-gray-600)" />
            </button>
          </div>

          <ul class="ai-chatbot-modal__sessions-list">
            <li v-if="sessions.length === 0" class="ai-chatbot-modal__sessions-empty">
              <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
                대화가 없습니다.
              </Typography>
            </li>
            <li
              v-for="session in sessions"
              :key="session.sessionId"
              class="ai-chatbot-modal__sessions-item"
              :class="{
                'ai-chatbot-modal__sessions-item--active': session.sessionId === activeSessionId,
              }"
            >
              <button
                type="button"
                class="ai-chatbot-modal__sessions-title"
                @click="handleSelectSession(session.sessionId)"
              >
                <Typography variant="body-md-r" color="var(--color-neutral-black)" nowrap>
                  {{ session.title || '새 대화' }}
                </Typography>
              </button>
              <button
                type="button"
                class="ai-chatbot-modal__icon-btn"
                aria-label="메뉴"
                @click="toggleMenu(session.sessionId)"
              >
                <Icon name="more_vert" :size="20" color="var(--color-neutral-gray-600)" />
              </button>
              <div v-if="menuOpenId === session.sessionId" class="ai-chatbot-modal__sessions-menu">
                <button type="button" @click="openRename(session)">이름 변경</button>
                <button type="button" @click="openDelete(session)">삭제</button>
              </div>
            </li>
          </ul>
        </div>

        <section ref="messagesRef" class="ai-chatbot-modal__messages" aria-label="AI Chatbot 대화">
          <article
            v-if="messages.length === 0"
            class="ai-chatbot-modal__message ai-chatbot-modal__message--bot"
          >
            <span class="ai-chatbot-modal__avatar" aria-hidden="true">
              <Icon name="smart_toy" :size="20" color="var(--color-primary-500)" />
            </span>
            <Typography variant="body-md-r" color="var(--color-neutral-black)" line-height="1.5">
              안녕하세요! 무엇을 도와드릴까요?
            </Typography>
          </article>

          <article
            v-for="message in messages"
            :key="message.id"
            class="ai-chatbot-modal__message"
            :class="`ai-chatbot-modal__message--${message.role}`"
          >
            <span v-if="message.role === 'bot'" class="ai-chatbot-modal__avatar" aria-hidden="true">
              <Icon name="smart_toy" :size="20" color="var(--color-primary-500)" />
            </span>
            <Typography
              :variant="message.role === 'bot' ? 'body-md-r' : 'body-lg-r'"
              :color="
                message.status === 'error'
                  ? 'var(--color-primary-500)'
                  : 'var(--color-neutral-black)'
              "
              line-height="1.5"
            >
              {{ message.content || message.step || '응답을 준비하고 있어요…' }}
            </Typography>
          </article>
        </section>

        <footer class="ai-chatbot-modal__composer">
          <div v-if="suggestions.length" class="ai-chatbot-modal__chips">
            <button
              v-for="suggestion in suggestions"
              :key="suggestion"
              type="button"
              class="ai-chatbot-modal__chip"
              @click="handleSuggestion(suggestion)"
            >
              {{ suggestion }}
            </button>
          </div>
          <div class="ai-chatbot-modal__input">
            <AppTextarea
              v-model="draft"
              :rows="2"
              placeholder="입력하세요"
              :disabled="sending"
              full-width
              @keydown.enter.exact.prevent="handleSend"
            />
            <button
              type="button"
              class="ai-chatbot-modal__send"
              aria-label="전송"
              :disabled="sending || !draft.trim()"
              @click="handleSend"
            >
              <Icon name="send" :size="32" color="var(--color-neutral-white)" />
            </button>
          </div>
        </footer>
      </div>
    </aside>
  </Teleport>

  <AppModal
    :model-value="Boolean(renameTarget)"
    title="채팅 이름 변경"
    width="360px"
    confirm-label="확인"
    cancel-label="취소"
    @update:model-value="(value) => !value && (renameTarget = undefined)"
    @confirm="confirmRename"
  >
    <AppInput v-model="renameDraft" full-width placeholder="대화 이름" />
  </AppModal>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

import type { ChatSession } from '@/apis/chatbot/chatbotApi'
import { AppButton, AppInput, AppModal, AppTextarea, Icon, Typography } from '@/components/app'
import { feedback } from '@/utils/feedback'

import { useAiChatbot } from './useAiChatbot'

const props = defineProps<{
  modelValue: boolean
}>()

const {
  messages,
  sessions,
  activeSessionId,
  sending,
  currentTitle,
  loadSessions,
  selectSession,
  startNew,
  sendMessage,
  rename,
  remove,
} = useAiChatbot()

const draft = ref('')
const messagesRef = ref<HTMLElement>()
const sessionListOpen = ref(false)
const menuOpenId = ref<string>()
const renameTarget = ref<ChatSession>()
const renameDraft = ref('')

// 마지막 봇 응답이 완료됐을 때만 연관 질문(suggestions) 노출
const suggestions = computed(() => {
  const last = messages.value.at(-1)
  return last?.role === 'bot' && last.status === 'done' ? (last.suggestions ?? []) : []
})

// 패널이 열릴 때 세션 목록 로드
watch(
  () => props.modelValue,
  (open) => {
    if (open) loadSessions()
  },
)

function handleSend(): void {
  const text = draft.value
  draft.value = ''
  sendMessage(text)
}

function handleSuggestion(text: string): void {
  sendMessage(text)
}

function handleNew(): void {
  startNew()
  draft.value = ''
  sessionListOpen.value = false
}

function toggleSessionList(): void {
  sessionListOpen.value = !sessionListOpen.value
  menuOpenId.value = undefined
}

async function handleSelectSession(sessionId: string): Promise<void> {
  menuOpenId.value = undefined
  sessionListOpen.value = false
  await selectSession(sessionId)
}

function toggleMenu(sessionId: string): void {
  menuOpenId.value = menuOpenId.value === sessionId ? undefined : sessionId
}

function openRename(session: ChatSession): void {
  renameTarget.value = session
  renameDraft.value = session.title
  menuOpenId.value = undefined
}

async function confirmRename(): Promise<void> {
  const target = renameTarget.value
  if (!target) return

  await rename(target.sessionId, renameDraft.value)
  renameTarget.value = undefined
}

async function openDelete(session: ChatSession): Promise<void> {
  menuOpenId.value = undefined
  const confirmed = await feedback.confirmDelete('대화 내용을 삭제하시겠습니까?')
  if (confirmed) await remove(session.sessionId)
}

// 메시지가 늘거나 스트리밍으로 내용이 길어지면 항상 하단으로 스크롤
watch(
  () => messages.value.map((message) => message.content).join(''),
  async () => {
    await nextTick()
    const el = messagesRef.value
    if (el) el.scrollTop = el.scrollHeight
  },
)
</script>

<style scoped lang="scss">
.ai-chatbot-panel {
  position: fixed;
  inset: 50% auto auto 50%;
  z-index: 3000;
  width: 450px;
  max-width: calc(100vw - 32px);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.ai-chatbot-panel__surface {
  position: relative;
  display: flex;
  flex-direction: column;
  height: min(800px, calc(100vh - 32px));
  overflow: hidden;
  pointer-events: auto;
  background: linear-gradient(180deg, var(--color-primary-100) 0%, #f2f2f9 100%);
  border-radius: 8px;
  box-shadow: 0 0 20px rgb(0 0 0 / 20%);
}

@media (min-width: 1122px) {
  .ai-chatbot-panel {
    transform: translate(calc(-50% + 324px), -50%);
  }
}

.ai-chatbot-modal {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    height: 48px;
    padding: 0 16px;
    background: var(--color-neutral-white);
    box-shadow: 0 2px 3px rgb(0 0 0 / 5%);
  }

  &__title {
    flex: 1 1 auto;
    min-width: 0;
    margin: 0 8px;
  }

  &__icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 32px;
    height: 32px;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: 6px;
    cursor: pointer;

    &:hover {
      background: var(--color-neutral-gray-100);
    }
  }

  &__sessions {
    position: absolute;
    inset: 48px auto 0 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    width: 78%;
    background: var(--color-neutral-white);
    box-shadow: 2px 0 12px rgb(0 0 0 / 15%);
  }

  &__sessions-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    height: 44px;
    padding: 0 8px 0 16px;
    border-bottom: 1px solid var(--color-neutral-gray-200);
  }

  &__sessions-list {
    flex: 1 1 auto;
    min-height: 0;
    padding: 8px 0;
    margin: 0;
    overflow-y: auto;
    list-style: none;
  }

  &__sessions-empty {
    padding: 24px 16px;
    text-align: center;
  }

  &__sessions-item {
    position: relative;
    display: flex;
    align-items: center;
    padding: 0 8px 0 16px;

    &:hover {
      background: var(--color-neutral-gray-100);
    }

    &--active {
      background: var(--color-primary-100);
    }
  }

  &__sessions-title {
    flex: 1 1 auto;
    min-width: 0;
    padding: 12px 8px 12px 0;
    text-align: left;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  &__sessions-menu {
    position: absolute;
    top: 40px;
    right: 8px;
    z-index: 3;
    display: flex;
    flex-direction: column;
    min-width: 110px;
    overflow: hidden;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 15%);

    button {
      padding: 10px 14px;
      text-align: left;
      background: transparent;
      border: 0;
      cursor: pointer;
      @include typography('body-md-r');

      &:hover {
        background: var(--color-neutral-gray-100);
      }
    }
  }

  &__messages {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: flex-end;
    gap: 16px;
    min-height: 0;
    padding: 32px 32px 16px;
    overflow: auto;
  }

  &__message {
    display: flex;
    min-width: 0;

    &--bot {
      align-self: stretch;
      align-items: center;
      gap: 16px;
      padding: 16px 24px;
      background: var(--color-neutral-white);
      border-radius: 0 16px 16px;
    }

    &--user {
      align-items: center;
      max-width: 570px;
      padding: 8px 16px;
      background: var(--color-primary-300);
      border-radius: 8px 8px 0;
    }
  }

  &__avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 32px;
    height: 32px;
    border-radius: 6px;
    background: var(--color-primary-100);
  }

  &__result {
    display: flex;
    flex-direction: column;
    gap: 26px;
    align-items: flex-start;
    min-width: 0;
  }

  &__composer {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex-shrink: 0;
    height: 154px;
    padding: 0 32px;
  }

  &__chips {
    position: absolute;
    top: -10px;
    left: 32px;
    display: flex;
    gap: 16px;
  }

  &__chip {
    padding: 10px 14px;
    color: var(--color-neutral-gray-400);
    background: var(--color-neutral-gray-300);
    border: 1px solid var(--color-neutral-gray-400);
    border-radius: 45px;
    box-shadow: 2px 2px 4px rgb(0 0 0 / 10%);
    cursor: pointer;
    @include typography('body-lg-r');
  }

  &__input {
    display: flex;
    align-items: flex-end;
    gap: 18px;
    width: 100%;
    padding: 12px 12px 12px 18px;
    background: var(--color-neutral-white);
    border-radius: 18px;

    // AppTextarea 기본 테두리/배경을 걷어내 커스텀 입력 박스에 맞춘다.
    :deep(.el-textarea__inner) {
      min-height: 0;
      height: 3em; // 2줄
      padding: 0;
      color: var(--color-neutral-black);
      background: transparent;
      border: 0;
      border-radius: 0;
      box-shadow: none;
      resize: none;
      @include typography('body-lg-r');

      &::placeholder {
        color: var(--color-neutral-gray-500);
      }

      &:hover,
      &:focus {
        border: 0;
        box-shadow: none;
      }
    }
  }

  &__send {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 42px;
    height: 42px;
    padding: 0;
    background: #d0d0d0;
    border: 0;
    border-radius: 8px;
    cursor: pointer;
  }
}
</style>
