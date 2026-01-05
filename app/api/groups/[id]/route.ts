import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { currentUser } from '@clerk/nextjs/server'
import { ensureUserExists } from '@/lib/auth/ensureUserExists';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: userId, emailAddresses, firstName, lastName } = user;
    const email = emailAddresses[0]?.emailAddress;

    await ensureUserExists(userId, email, firstName, lastName);

    // Get user's organization, create one if it doesn't exist (edge case)
    let userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    if (!userRecord?.organization) {
      // This shouldn't happen for existing groups, but handle it gracefully
      return NextResponse.json({ error: 'No organization found' }, { status: 400 })
    }

    const body = await req.json()
    const { name, description } = body

    // Verify the group belongs to the user's organization
    const existingGroup = await prisma.group.findFirst({
      where: {
        id: params.id,
        organizationId: userRecord.organization.id
      }
    })

    if (!existingGroup) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    const updatedGroup = await prisma.group.update({
      where: { id: params.id },
      data: { name, description }
    })

    return NextResponse.json(updatedGroup)
  } catch (err: any) {
    console.error('[GROUP_UPDATE_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: userId, emailAddresses, firstName, lastName } = user;
    const email = emailAddresses[0]?.emailAddress;

    await ensureUserExists(userId, email, firstName, lastName);

    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    if (!userRecord?.organization) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 })
    }

    // Verify the group belongs to the user's organization
    const existingGroup = await prisma.group.findFirst({
      where: {
        id: params.id,
        organizationId: userRecord.organization.id
      }
    })

    if (!existingGroup) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    // Check if group has associated tests or participants
    const groupWithCounts = await prisma.group.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            tests: true,
            participants: true
          }
        }
      }
    })

    if (groupWithCounts && (groupWithCounts._count.tests > 0 || groupWithCounts._count.participants > 0)) {
      return NextResponse.json({
        error: 'Cannot delete group with associated tests or participants. Please remove them first.'
      }, { status: 400 })
    }

    await prisma.group.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('[GROUP_DELETE_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}