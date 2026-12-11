/**
 * Blob을 브라우저 다운로드(파일 저장)로 트리거한다.
 *
 * @param blob 저장할 파일 데이터
 * @param fileName 저장 다이얼로그에 기본으로 보일 파일명
 */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
