export type UserAuditFilterKey = 'empNo' | 'actionType' | 'actorId' | 'startAt' | 'endAt'

export type UserAuditFilters = Record<UserAuditFilterKey, string>
