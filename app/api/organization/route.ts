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

    let userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    // Auto-create organization if it doesn't exist
    if (!userRecord?.organization) {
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

      return NextResponse.json(organization)
    }

    return NextResponse.json(userRecord.organization)
  } catch (err: any) {
    console.error('[ORGANIZATION_FETCH_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: userId, emailAddresses, firstName, lastName } = user;
    const email = emailAddresses[0]?.emailAddress;

    await ensureUserExists(userId, email, firstName, lastName);

    let userRecord = await prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true }
    })

    // Auto-create organization if it doesn't exist (fallback)
    if (!userRecord?.organization) {
      const organization = await prisma.organization.create({
        data: {
          name: `${firstName || 'User'}'s Organization`,
          contactEmail: email || '',
          description: 'Please update your organization details in settings'
        }
      })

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
    const { name, description, website, contactEmail } = body

    const updatedOrganization = await prisma.organization.update({
      where: { id: userRecord.organization.id },
      data: {
        name,
        description,
        website,
        contactEmail
      }
    })

    return NextResponse.json(updatedOrganization)
  } catch (err: any) {
    console.error('[ORGANIZATION_UPDATE_ERROR]', err)
    return NextResponse.json({ error: err.message || 'Something went wrong' }, { status: 500 })
  }
}