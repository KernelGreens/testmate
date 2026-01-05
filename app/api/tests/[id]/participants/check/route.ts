import { NextResponse } from 'next/server'
import {prisma} from '@/lib/prisma'

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { email } = await req.json()
  const {id: testId} = await params

  // First, get the test to check authMode and groupId
  const test = await prisma.test.findUnique({
    where: { id: testId },
    select: { authMode: true, groupId: true }
  })

  if (!test) {
    return NextResponse.json({ error: 'Test not found' }, { status: 404 })
  }

  const participant = await prisma.participant.findUnique({
    where: { testId_email: { testId: testId, email: email.toLowerCase() } },
    select: { id: true, groupId: true }
  })

  if (!participant) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // For exclusive participants with group, check if participant is in the correct group
  if (test.authMode === 'exclusiveParticipants' && test.groupId) {
    if (participant.groupId !== test.groupId) {
      return NextResponse.json({ error: 'Access denied: Not in the correct group' }, { status: 403 })
    }
  }

  return NextResponse.json({ participantId: participant.id })
}
