// 도면 위 버튼(마커) 편집 단위. MapStage(렌더/드래그)와 useMapMarkers(상태)가 공유한다.
export interface MapMarker {
  key: string
  id?: number
  imageId: number
  title: string
  linkId: number
  areaPositionX: number
  areaPositionY: number
  areaSizeWidth: number
  areaSizeHeight: number
  sortOrder: number
}
