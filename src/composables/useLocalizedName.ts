import { useI18n } from 'vue-i18n'

export interface LocalizedNameFields {
  nameKo?: string | null
  nameEn?: string | null
}

/**
 * 현재 i18n locale에 맞춰 도메인 데이터의 `nameKo`/`nameEn` 중 하나를 선택
 */
export function useLocalizedName() {
  const { locale } = useI18n()

  function localizedName(item: LocalizedNameFields | null | undefined): string {
    if (!item) return ''
    const primary = locale.value === 'en' ? item.nameEn : item.nameKo
    const fallback = locale.value === 'en' ? item.nameKo : item.nameEn
    return primary || fallback || ''
  }

  /**
   * 현재 locale에 해당하는 서버 이름 필드명을 만든다. (예: 'sensorName' → 'sensorNameKo' | 'sensorNameEn')
   * localizedName으로 표시하는 컬럼의 정렬 기준(sortField)을 표시값과 맞출 때 쓴다.
   * 서버 응답에 En 필드가 실제로 있는 경우에만 사용한다.
   */
  function localizedNameField(baseField: string): string {
    return `${baseField}${locale.value === 'en' ? 'En' : 'Ko'}`
  }

  return { localizedName, localizedNameField }
}
