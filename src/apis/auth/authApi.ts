import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type LoginRequest = components['schemas']['LoginRequest']
export type LoginApiResponse = components['schemas']['ApiResponseLoginResponse']
export type LoginResponse = LoginApiResponse['data']
// SSO 로그인 세션이면 ssoLogoutUrl이 내려온다(일반 로그인이면 null). generated 미반영이라 로컬 확장.
export interface LogoutApiResponse {
  status?: string
  code?: number
  message?: string
  data?: {
    ssoLogoutUrl?: string | null
  } | null
}
export type ChangePasswordRequest = components['schemas']['ChangePasswordRequest']
export type ChangePasswordApiResponse = components['schemas']['ApiResponseVoid']
export type ChangeMyLanguageRequest = components['schemas']['ChangeMyLanguageRequest']
export type ChangeMyLanguageApiResponse = components['schemas']['ApiResponseVoid']
export type ResetPasswordRequest = components['schemas']['ResetPasswordRequest']
export type ResetPasswordApiResponse = components['schemas']['ApiResponseVoid']

// SSO SSO 인증 시작 요청/응답. generated schema 미반영이라 당분간 로컬 타입으로 둔다.
export interface SsoAuthorizeRequest {
  siteCode: string
  // 제조포털 진입 경로에서만 넘어온다. 로그인 화면 진입에서는 생략.
  plantCd?: string
  scrId?: string
  returnPath?: string
}

export interface SsoAuthorizeApiResponse {
  status?: string
  code?: number
  message?: string
  data?: {
    // available:true → authorizeUrl 로 이동. false → SSO 서버 장애(정상 응답), 아이디/비밀번호 로그인 폴백.
    available: boolean
    authorizeUrl: string | null
  }
}

// retpg 콜백: SSO 인증 완료 후 쿼리(state·code 또는 error)를 그대로 넘긴다.
export interface SsoCallbackRequest {
  state: string
  code?: string
  error?: string
  errorDescription?: string
}

export interface SsoCallbackApiResponse {
  status?: string
  code?: number
  message?: string
  data?: {
    // 기존 /auth/login 과 동일한 LoginResponse (메뉴·노드 트리 포함)
    login: LoginResponse
    plantCd: string | null
    scrId: string | null
    returnPath?: string | null
  }
}

export async function login(payload: LoginRequest): Promise<LoginApiResponse> {
  const { data } = await axiosInstance.post<LoginApiResponse>('/auth/login', payload)

  return data
}

export async function logout(): Promise<LogoutApiResponse> {
  const { data } = await axiosInstance.post<LogoutApiResponse>('/auth/logout')

  return data
}

export async function getMe(): Promise<LoginApiResponse> {
  const { data } = await axiosInstance.get<LoginApiResponse>('/auth/me')

  return data
}

export async function changePassword(
  payload: ChangePasswordRequest,
): Promise<ChangePasswordApiResponse> {
  const { data } = await axiosInstance.put<ChangePasswordApiResponse>('/auth/password', payload)

  return data
}

export async function changeMyLanguage(
  payload: ChangeMyLanguageRequest,
): Promise<ChangeMyLanguageApiResponse> {
  const { data } = await axiosInstance.put<ChangeMyLanguageApiResponse>(
    '/auth/me/language',
    payload,
  )

  return data
}

// SSO SSO 인증 시작. siteCode로 authorizeUrl을 받아 호출측에서 브라우저를 이동시킨다.
export async function ssoAuthorize(payload: SsoAuthorizeRequest): Promise<SsoAuthorizeApiResponse> {
  const { data } = await axiosInstance.post<SsoAuthorizeApiResponse>('/auth/sso/authorize', payload)

  return data
}

// retpg 콜백: state·code(또는 error)를 넘겨 토큰 교환/검증 후 로그인 결과를 받는다.
export async function ssoCallback(payload: SsoCallbackRequest): Promise<SsoCallbackApiResponse> {
  const { data } = await axiosInstance.post<SsoCallbackApiResponse>('/auth/sso/callback', payload)

  return data
}

// 비밀번호 초기화: 사번/이메일로 임시 비밀번호를 이메일 발송
export async function resetPassword(
  payload: ResetPasswordRequest,
): Promise<ResetPasswordApiResponse> {
  const { data } = await axiosInstance.post<ResetPasswordApiResponse>(
    '/auth/reset-password',
    payload,
  )

  return data
}
