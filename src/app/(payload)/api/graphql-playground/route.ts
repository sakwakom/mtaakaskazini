import { NextResponse } from 'next/server'

export const GET = () =>
  new NextResponse('Not Found', {
    status: 404,
    headers: { 'X-Robots-Tag': 'noindex, nofollow' },
  })
