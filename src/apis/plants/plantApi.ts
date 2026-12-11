import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type PlantResponse = components['schemas']['PlantResponse']

// 공장 목록. 드롭다운 옵션용으로 전체를 한 번에 받는다(공장 수가 적음).
export async function getPlantList(): Promise<PlantResponse[]> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseListPlantResponse']>(
    '/plants',
    { params: { size: 100 } },
  )

  return data.data ?? []
}
