export type DataTableRowId = string | number

export function resolveRowId<T extends object>(
  row: T,
  getRowId?: (row: T) => DataTableRowId | undefined,
): DataTableRowId | undefined {
  if (getRowId) {
    return getRowId(row)
  }

  if (!('id' in row)) {
    return undefined
  }

  const id = row.id

  return typeof id === 'string' || typeof id === 'number' ? id : undefined
}
