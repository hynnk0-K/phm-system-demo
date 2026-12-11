import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    public?: boolean // 인증 없이 접근 가능한 라우트(로그인·공개 페이지 등)
    menuCode?: string
    mainContainerFit?: boolean //  true면 MainContainer 높이를 채우고 바깥 스크롤 대신 내부(테이블·PDF 등) 스크롤 사용
    mainContainerMinHeight?: number // 콘텐츠 최소 높이(px)
    mainContainerMinWidth?: number // 콘텐츠 최소 너비(px)
  }
}
