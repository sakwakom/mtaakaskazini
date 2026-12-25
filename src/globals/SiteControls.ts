import { revalidatePath } from 'next/cache'
import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { NAV_CONTROLS, PAGE_CONTROLS, SECTION_CONTROLS } from '../lib/siteControls'

function buildCheckboxFields(
  items: readonly { key: string; label: string; description: string }[],
) {
  return items.map((item) => ({
    name: item.key,
    type: 'checkbox' as const,
    defaultValue: true,
    label: item.label,
    admin: { description: item.description },
  }))
}

export const SiteControls: GlobalConfig = {
  slug: 'site-controls',
  label: 'Site Visibility Controls',
  admin: {
    group: 'System',
    description:
      'Toggle pages, navigation menus, homepage sections, ads, and pushed charts on or off without touching code. Admin, login, and health endpoints can never be locked out.',
  },
  access: {
    read: () => true,
    update: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      ({ req, data }) => {
        if (req.user) {
          return {
            ...data,
            updatedByName: req.user.name || req.user.email || 'Staff',
          }
        }
        return data
      },
    ],
    afterChange: [
      ({ doc }) => {
        try {
          revalidatePath('/', 'layout')
        } catch {
          // Outside Next.js request context (e.g. CLI migration/seed)
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'pages',
          label: 'Pages & Routes',
          description:
            'Turn entire public sections offline gracefully. Critical routes (/Kaskazini, /login, /readyz, /admin-dashboard, /agent) stay protected.',
          fields: buildCheckboxFields(PAGE_CONTROLS),
        },
        {
          name: 'nav',
          label: 'Navigation & Menus',
          description: 'Show or hide top bar links, mega menus, and header controls.',
          fields: buildCheckboxFields(NAV_CONTROLS),
        },
        {
          name: 'sections',
          label: 'Sections & Widgets',
          description: 'Show or hide homepage bands, tickers, banners, ad slots, and pushed charts.',
          fields: buildCheckboxFields(SECTION_CONTROLS),
        },
        {
          label: 'Notice & Audit',
          fields: [
            {
              name: 'maintenanceBannerEnabled',
              type: 'checkbox',
              defaultValue: false,
              label: 'Show site-wide notice banner',
            },
            {
              name: 'maintenanceBannerText',
              type: 'text',
              maxLength: 240,
              label: 'Notice banner message',
              admin: {
                description: 'Displayed calmly at the top of the public site when enabled.',
              },
            },
            {
              name: 'updatedByName',
              type: 'text',
              label: 'Last updated by',
              admin: { readOnly: true },
            },
          ],
        },
      ],
    },
  ],
}
