import { NextResponse } from 'next/server'

const NOT_FOUND = () =>
  new NextResponse('Not Found', {
    status: 404,
    headers: { 'X-Robots-Tag': 'noindex, nofollow' },
  })

export const POST = NOT_FOUND
export const GET = NOT_FOUND
export const OPTIONS = NOT_FOUND
