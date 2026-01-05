import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { currentUser } from '@clerk/nextjs/server'
import { ensureUserExists } from '@/lib/auth/ensureUserExists';

export async function GET() {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: userId, emailAddresses, firstName, lastName } = user;
    const email = emailAddresses[0]?.emailAddress;

    await ensureUserExists(userId, email, firstName, lastName);

    // Get user's organization
    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    // If no organization, return empty array (user hasn't created any groups yet)
    if (!userRecord?.organization) {
      return NextResponse.json([])
    }

    const groups = await prisma.group.findMany({
      where: { organizationId: userRecord.organization.id },
      include: {
        _count: {
          select: {
            participants: true,
            tests: true
          }
        }
      }
    })

    return NextResponse.json(groups)
  } catch (err: any) {
    console.error('[GROUPS_FETCH_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: userId, emailAddresses, firstName, lastName } = user;
    const email = emailAddresses[0]?.emailAddress;

    await ensureUserExists(userId, email, firstName, lastName);

    // Get user's organization, create one if it doesn't exist
    let userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    if (!userRecord?.organization) {
      // Auto-create organization for the user
      const organization = await prisma.organization.create({
        data: {
          name: `${firstName || 'User'}'s Organization`,
          contactEmail: email || '',
          description: 'Please update your organization details in settings'
        }
      })

      // Update user to belong to this organization
      await prisma.user.update({
        where: { id: userId },
        data: { organizationId: organization.id }
      })

      userRecord = {
        ...userRecord,
        organization
      }
    }

    const body = await req.json()
    const { name, description } = body

    const group = await prisma.group.create({
      data: {
        name,
        description,
        organizationId: userRecord.organization.id
      }
    })

    return NextResponse.json(group)
  } catch (err: any) {
    console.error('[GROUP_CREATION_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}