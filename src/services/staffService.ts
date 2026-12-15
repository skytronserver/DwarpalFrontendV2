import { api } from './api'

export async function createHr(payload: FormData): Promise<unknown> {
    const { data } = await api.post('/hr/create/', payload, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })
    return data
}

export async function createTechAdmin(payload: FormData): Promise<unknown> {
    const { data } = await api.post('/tech-admin/create/', payload, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })
    return data
}