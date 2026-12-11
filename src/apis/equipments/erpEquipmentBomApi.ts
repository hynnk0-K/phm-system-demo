import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type ErpEquipmentBomResponse = components['schemas']['ErpEquipmentBomResponse']

type ErpEquipmentBomListResponse = components['schemas']['ApiResponseListErpEquipmentBomResponse']

/** 설비 번호(EQUNR) 기준 BOM/자재 목록 조회 (비페이징, 전체 반환) */
export async function getBomByEquipmentNo(equipmentNo: string): Promise<ErpEquipmentBomResponse[]> {
  const { data } = await axiosInstance.get<ErpEquipmentBomListResponse>(
    `/erp-equipment-boms/by-equipment/${equipmentNo}`,
  )

  return data.data ?? []
}
