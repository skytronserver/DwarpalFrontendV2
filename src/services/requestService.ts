import { api } from './api'

export interface MyRequest {
  id: number
  category: string
  subject: string
  status: string
  submitted_at: string | null
  reviewed_at: string | null
  rejection_reason: string | null
  items?: { ref: string; name: string; status: string; rejection_reason: string }[]
}

/** Everything the signed-in HR user has sent to the Admin, newest first. */
export async function getMyRequests(): Promise<MyRequest[]> {
  const { data } = await api.get<{ results: MyRequest[] }>('/departments/setup/submit/')
  return data.results
}

/** How many requests of each kind wait for the Admin. */
export async function getPendingCounts(): Promise<{
  total: number
  counts: Record<string, number>
}> {
  const { data } = await api.get('/admin/pending-tasks/counts/')
  return data
}
