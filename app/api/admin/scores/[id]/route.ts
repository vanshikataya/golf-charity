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
    score?: number
    course?: string | null
    played_at?: string
  }

  const updates: Record<string, unknown> = {}
  if (typeof body.score === 'number') updates.score = body.score
  if (typeof body.course === 'string' || body.course === null) updates.course = body.course
  if (typeof body.played_at === 'string') updates.played_at = body.played_at

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('scores')
    .update(updates)
    .eq('id', id)
    .select('id, user_id, score, course, played_at, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ score: data })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminUser()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { id } = await context.params
  const admin = createAdminClient()
  const { error } = await admin.from('scores').delete().eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ deleted: true })
}
