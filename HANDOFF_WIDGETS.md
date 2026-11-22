# Handoff: Admin Dashboard & User Preferences

## Current State
- Admin widgets are fully functional.
- Custom Admin Dashboard (`/admin-dashboard`) and League Dashboard (with CSV/PDF export) are built.
- Preference Center popup and `/account` page are built.
- The `departments` field was added to `Users` and the DB migration was successfully applied.
- **BUG TO FIX**: `src/app/(frontend)/collect/page.tsx` has an import error: `Cannot find module '@/lib/dataEngine/scope'`. This must be fixed.
- **BUG TO FIX**: Run `npm run generate:importmap` to clear the `HomeGroundAutofill` cache error.

## Immediate Next Actions (Run these patches first)
To finish the department access control, you need to update `roles.ts` and `AdminSidebar.tsx`.

### Action 1: Update `roles.ts`
Append the `isSportsStaff` and `isTechStaff` helpers.
### Action 2: Update `AdminSidebar.tsx`
Pass `user` to the sidebar component in `src/app/(frontend)/admin-dashboard/layout.tsx` and filter the `NAV_GROUPS` in `AdminSidebar.tsx` based on `user.departments`.

## Paused / Open Tracks
1. **Competition Entries**: Still paused. Need to run the migration for `entryTeams`, `eliminationRule`, `qualifyPlaces`, `homePens`/`awayPens`.
2. **Quiz Auto-Settle & Timing**: Paused. Needs to be added to `QuizChallenges` and `Quizzes`.
3. **Data Matrix Dashboard**: The `[Chart Component Placeholder]` on `/admin-dashboard` overview needs to be built.