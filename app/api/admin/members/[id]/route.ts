import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminUser()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { id } = await context.params
  const body = (await request.json()) as {
    full_name?: string
    role?: string
    subscription_active?: boolean
    charity_contribution_percent?: number
  }

  const updates: Record<string, unknown> = {}

  if (typeof body.full_name === 'string') updates.full_name = body.full_name
  if (typeof body.role === 'string') updates.role = body.role
  if (typeof body.subscription_active === 'boolean') updates.subscription_active = body.subscription_active
  if (typeof body.charity_contribution_percent === 'number') {
    updates.charity_contribution_percent = body.charity_contribution_percent
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('profiles')
    .update(updates)
    .eq('id', id)
    .select('id, full_name, role, subscription_active, charity_id, charity_contribution_percent, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ member: data })
}
