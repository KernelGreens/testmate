'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Building, Edit } from 'lucide-react'

interface Organization {
  id: string
  name: string
  description?: string
  website?: string
  contactEmail: string
}

export const OrganizationSettings = () => {
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website: '',
    contactEmail: ''
  })

  useEffect(() => {
    fetchOrganization()
  }, [])

  const fetchOrganization = async () => {
    try {
      const res = await fetch('/api/organization')
      if (res.ok) {
        const data = await res.json()
        setOrganization(data)
        setFormData({
          name: data.name || '',
          description: data.description || '',
          website: data.website || '',
          contactEmail: data.contactEmail || ''
        })
      } else {
        toast.error('Failed to load organization details')
      }
    } catch (error) {
      console.error('Error fetching organization:', error)
      toast.error('Failed to fetch organization details')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateOrganization = async () => {
    if (!formData.name.trim()) {
      toast.error('Organization name is required')
      return
    }

    if (!formData.contactEmail.trim()) {
      toast.error('Contact email is required')
      return
    }

    try {
      const res = await fetch('/api/organization', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        toast.success('Organization updated successfully')
        setIsEditDialogOpen(false)
        fetchOrganization()
      } else {
        toast.error('Failed to update organization')
      }
    } catch (error) {
      console.error('Error updating organization:', error)
      toast.error('Failed to update organization')
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Organization</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Organization
            </CardTitle>
            <CardDescription>
              Manage your organization's details and branding
              {organization?.description === 'Please update your organization details in settings' && (
                <span className="block text-amber-600 mt-1 text-sm">
                  ⚠️ Please update your organization details for a professional appearance
                </span>
              )}
            </CardDescription>
          </div>
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Organization</DialogTitle>
                <DialogDescription>
                  Update your organization's information.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="org-name">Organization Name *</Label>
                  <Input
                    id="org-name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Acme Corporation"
                  />
                </div>
                <div>
                  <Label htmlFor="org-description">Description</Label>
                  <Textarea
                    id="org-description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of your organization"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="org-website">Website</Label>
                  <Input
                    id="org-website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    placeholder="https://www.example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="org-email">Contact Email *</Label>
                  <Input
                    id="org-email"
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData(prev => ({ ...prev, contactEmail: e.target.value }))}
                    placeholder="contact@company.com"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateOrganization}>Update Organization</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {organization ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Name</Label>
                <p className="text-lg font-semibold">{organization.name}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Contact Email</Label>
                <p>{organization.contactEmail}</p>
              </div>
              {organization.website && (
                <div className="md:col-span-2">
                  <Label className="text-sm font-medium text-gray-500">Website</Label>
                  <p>
                    <a
                      href={organization.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {organization.website}
                    </a>
                  </p>
                </div>
              )}
            </div>
            {organization.description && (
              <div>
                <Label className="text-sm font-medium text-gray-500">Description</Label>
                <p className="mt-1">{organization.description}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Loading organization details...</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}