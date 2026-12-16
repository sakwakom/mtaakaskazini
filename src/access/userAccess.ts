/**
 * userAccess.ts
 * Access rules for the Users collection. Payload's default lets ANY signed-in user update or
 * delete ANY account (and sign-up is open), which allows account takeover by changing another
 * user's email or password. Sign-up and scripts use the Local API and are not limited by these.
 */
import type { Access } from 'payload'
import { isAdmin } from './roles'

/** Only admins create, delete or unlock accounts through the API or the admin panel. */
export const usersCreate: Access = ({ req }) => Boolean(isAdmin(req.user))
export const usersDelete: Access = ({ req }) => Boolean(isAdmin(req.user))
export const usersUnlock: Access = ({ req }) => Boolean(isAdmin(req.user))

/** Admins may update anyone; everybody else only their own record. */
export const usersUpdate: Access = ({ req }) => {
  if (isAdmin(req.user)) return true
  return req.user ? { id: { equals: req.user.id } } : false
}
