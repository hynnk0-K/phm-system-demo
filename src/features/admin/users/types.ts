import type { AppTableEditableRow } from '@/components/data-table'

export interface UserFilters {
  empNo: string
  name: string
  roleCode: string
  manageShops: string
}

export type UserFilterKey = keyof UserFilters

export interface RoleOption {
  value: string
  label: string
}

export interface UserRow extends AppTableEditableRow {
  empNo: string
  name: string
  roleCode: string
  plantCode: string
  manageShop: string[]
  email: string
  isReportRecipient: boolean
  isAccountLocked: boolean
  lastPasswordChangeAt: string
  lastLoginAt: string
  companyCd: string
  language: string
}
