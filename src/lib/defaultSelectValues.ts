import type { CollectionBeforeChangeHook } from 'payload'

/**
 * Sets default values for select fields on create only.
 * Replaces the `defaultValue` property on select fields, which caused
 * PostgreSQL enum migration issues. See payload.config.ts beforeSchemaInit.
 */
export const applySelectDefaults =
  (defaults: Record<string, unknown>): CollectionBeforeChangeHook =>
  ({ data, operation }) => {
    if (operation === 'create') {
      for (const [key, val] of Object.entries(defaults)) {
        if (data[key] == null) data[key] = val
      }
    }
    return data
  }