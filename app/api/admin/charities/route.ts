import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const auth = await requireAdminUser()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const body = (await request.json()) as {
    name?: string
    description?: string
    active?: boolean
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('charities')
    .insert({
      name: body.name,
      description: body.description ?? '',
      active: body.active ?? true,
    })
    .select('*')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ charity: data })
}
