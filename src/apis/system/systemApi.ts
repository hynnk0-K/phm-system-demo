import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type LangMessagesResponse = components['schemas']['ApiResponseMapStringLangText']
export type LocaleMessages = Record<string, string>

export async function getSystemLanguageMessages(lang: string): Promise<LocaleMessages> {
  const { data } = await axiosInstance.get<LangMessagesResponse>('/system/lang', {
    params: {
      lang,
    },
  })

  const rawMessages = data.data ?? {}
  const messages: LocaleMessages = {}
  for (const [key, value] of Object.entries(rawMessages)) {
    if (value.text !== undefined) {
      messages[key] = value.text
    }
  }

  return messages
}
