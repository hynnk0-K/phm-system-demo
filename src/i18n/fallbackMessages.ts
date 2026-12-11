import type { AppLocale, AppLocaleMessages } from './locales'

// API가 불가한 상황(콜드 스타트 + /system/lang 실패)에서도 반드시 보여야 하는
// 로그인/인증 플로우 텍스트만 fallback으로 유지한다. 일반 화면 키는 백엔드
// (/system/lang, I18nPage에서 관리) + SWR 캐시에 의존하고 여기 추가하지 않는다.
//
// 키 = 백엔드 공통코드(/system/lang) 코드값.
export const fallbackMessages: Record<AppLocale, AppLocaleMessages> = {
  ko: {
    // 로그인
    'LOGIN.BRAND': '안성알파라인',
    'LOGIN.SAVE_ID': '아이디 저장하기',
    'LOGIN.LANGUAGE': '언어',
    'LOGIN.FIND_PASSWORD': '비밀번호 찾기',
    'LOGIN.LOGIN': '로그인',
    'LOGIN.ERROR_DEFAULT': '로그인에 실패했습니다. 입력값을 다시 확인해 주세요.',
    'LOGIN.ERROR_SERVER': '일시적인 서버 오류로 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
    // 공통 버튼/입력
    'BUTTON.CONFIRM': '확인',
    'BUTTON.CANCEL': '취소',
    'BUTTON.CLOSE': '닫기',
    'COMMON.INPUT_PLACEHOLDER': '입력',
    // 비밀번호 변경
    'LOGIN.CHANGE_PASSWORD': '비밀번호 변경',
    'LOGIN.CURRENT_PASSWORD': '현재 비밀번호',
    'LOGIN.NEW_PASSWORD': '새 비밀번호',
    'LOGIN.NEW_PASSWORD_INPUT': '새 비밀번호 입력',
    'LOGIN.ERROR_NEW_PASSWORD_REQUIRED': '새 비밀번호를 입력해 주세요.',
    'LOGIN.ERROR_PASSWORD_MISMATCH': '새 비밀번호가 일치하지 않습니다.',
    'LOGIN.ERROR_PASSWORD_NOT_CHECKED': '새 비밀번호 일치 확인을 먼저 진행해 주세요.',
    'LOGIN.CHANGE_PASSWORD_SUCCESS': '비밀번호가 변경되었습니다.',
    // 임시 비밀번호 발급
    'LOGIN.ISSUE_TEMP_PASSWORD': '임시 비밀번호 발급',
    'LOGIN.EMPLOYEE_NO': '사번',
    'LOGIN.EMAIL': '이메일',
    'LOGIN.ERROR_EMP_NO_REQUIRED': '사번을 입력해 주세요.',
    'LOGIN.ERROR_EMAIL_REQUIRED': '이메일을 입력해 주세요.',
    'LOGIN.ERROR_EMAIL_INVALID': '이메일 형식이 올바르지 않습니다.',
    'LOGIN.RESET_PASSWORD_SUCCESS': '등록된 이메일로 임시 비밀번호를 발송했습니다.',
  },
  en: {
    // 로그인
    'LOGIN.BRAND': 'Anseong Alphaline',
    'LOGIN.SAVE_ID': 'Save ID',
    'LOGIN.LANGUAGE': 'Language',
    'LOGIN.FIND_PASSWORD': 'Find Password',
    'LOGIN.LOGIN': 'Login',
    'LOGIN.ERROR_DEFAULT': 'Login failed. Please check your credentials and try again.',
    'LOGIN.ERROR_SERVER': 'Login failed due to a temporary server error. Please try again shortly.',
    // 공통 버튼/입력
    'BUTTON.CONFIRM': 'Confirm',
    'BUTTON.CANCEL': 'Cancel',
    'BUTTON.CLOSE': 'Close',
    'COMMON.INPUT_PLACEHOLDER': 'Enter',
    // 비밀번호 변경
    'LOGIN.CHANGE_PASSWORD': 'Change Password',
    'LOGIN.CURRENT_PASSWORD': 'Current Password',
    'LOGIN.NEW_PASSWORD': 'New Password',
    'LOGIN.NEW_PASSWORD_INPUT': 'Enter New Password',
    'LOGIN.ERROR_NEW_PASSWORD_REQUIRED': 'Please enter the new password.',
    'LOGIN.ERROR_PASSWORD_MISMATCH': 'The new passwords do not match.',
    'LOGIN.ERROR_PASSWORD_NOT_CHECKED': 'Please verify that the new password matches first.',
    'LOGIN.CHANGE_PASSWORD_SUCCESS': 'Your password has been changed.',
    // 임시 비밀번호 발급
    'LOGIN.ISSUE_TEMP_PASSWORD': 'Issue Temporary Password',
    'LOGIN.EMPLOYEE_NO': 'Employee ID',
    'LOGIN.EMAIL': 'Email',
    'LOGIN.ERROR_EMP_NO_REQUIRED': 'Please enter your employee number.',
    'LOGIN.ERROR_EMAIL_REQUIRED': 'Please enter your email.',
    'LOGIN.ERROR_EMAIL_INVALID': 'The email format is invalid.',
    'LOGIN.RESET_PASSWORD_SUCCESS': 'A temporary password has been sent to the registered email.',
  },
}
