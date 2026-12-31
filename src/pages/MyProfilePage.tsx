import { useEffect, useState } from 'react'
import { EmployeeAvatar } from '../components/EmployeeAvatar'
import { ProfileImageInput } from '../components/ProfileImageInput'
import { Notice, PageHeader, primaryButton } from '../components/ui'
import { getApiError, getStoredRole } from '../services/api'
import { getMyProfile, updateMyPhoto, type MyProfile } from '../services/profileService'

export default function MyProfilePage() {
  // An employee photo is used for face recognition, so a new one needs Admin approval.
  const needsApproval = getStoredRole() === 'employee'
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    getMyProfile()
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Failed to load your profile.'))
      })
    return () => {
      active = false
    }
  }, [])

  const request = profile?.photo_request
  const isWaiting = request?.status === 'pending'

  const savePhoto = async () => {
    if (!photo) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      setProfile(await updateMyPhoto(photo))
      setPhoto(null)
      setMessage(
        needsApproval
          ? 'Your new photo was sent to the Admin for approval.'
          : 'Your profile photo has been updated.'
      )
    } catch (err) {
      setError(getApiError(err, 'Failed to update your photo.'))
    } finally {
      setSaving(false)
    }
  }

  const name = profile ? `${profile.first_name} ${profile.last_name}`.trim() : ''
  const rows: [string, string | null | undefined][] = profile
    ? [
        ['Role', profile.role.replaceAll('_', ' ')],
        ['Organization', profile.organization_name],
        ['Phone', profile.phone_number],
        ['Email', profile.email],
        ['Employee code', profile.employee_code],
        ['Department', profile.department],
        ['Section', profile.section],
        ['Designation', profile.designation],
        ['Joining date', profile.joining_date],
      ]
    : []

  return (
    <div className="w-full space-y-6 p-6">
      <PageHeader title="My Profile" subtitle="Your account details and photo" />
      <Notice error={error} message={message} />

      {profile && (
        <div className="max-w-3xl rounded-xl border border-[#e5e7eb] bg-white p-6">
          <div className="flex items-center gap-4 border-b border-[#f1f5f9] pb-5">
            <EmployeeAvatar
              key={profile.profile_image ?? 'none'}
              src={profile.profile_image}
              name={name}
              initials={name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0].toUpperCase())
                .join('')}
              size="lg"
            />
            <div>
              <h2 className="text-base font-bold text-[#111827]">{name}</h2>
              <p className="text-xs capitalize text-[#6b7280]">
                {profile.role.replaceAll('_', ' ').toLowerCase()}
              </p>
            </div>
          </div>

          {isWaiting ? (
            <p className="mt-5 text-xs font-semibold text-amber-700">
              Your new photo is waiting for Admin approval.
            </p>
          ) : (
            <div className="mt-5 max-w-md space-y-3">
              {request?.status === 'rejected' && (
                <p className="text-xs text-red-700">
                  Your last photo was rejected: {request.rejection_reason}
                </p>
              )}
              <p className="text-xs font-semibold text-[#374151]">
                {profile.profile_image ? 'Change photo' : 'Add a photo'} (file or webcam)
              </p>
              <ProfileImageInput accept="image/*" value={photo} onChange={setPhoto} />
              <button
                type="button"
                onClick={() => void savePhoto()}
                disabled={!photo || saving}
                className={primaryButton}
              >
                {saving ? 'Saving...' : needsApproval ? 'Send for Approval' : 'Save Photo'}
              </button>
            </div>
          )}

          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {rows
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium text-[#6b7280]">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#111827]">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      )}
    </div>
  )
}
