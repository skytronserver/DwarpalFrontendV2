import axios from 'axios'

//Centralized API configuration
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})


//Authentication (Token handling)
export const AUTH_TOKEN_KEY = 'auth_token'
export const USER_ROLE_KEY = 'user_role'
export type UserRole = 'superadmin' | 'admin' | 'hr' | 'techadmin' | 'employee'

export function normalizeRole(rawRole?: string | null): UserRole {
    const value = (rawRole ?? '').toLowerCase().replace(/[\s_-]/g, '')
    if (value.includes('superadmin')) return 'superadmin'
    if (value.includes('employee')) return 'employee'
    if (value === 'hr' || value.includes('humanresource')) return 'hr'
    if (value.includes('techadmin')) return 'techadmin'
    if (
        value === 'admin' ||
        value.includes('administrator') ||
        value.includes('organizationadmin') ||
        value.includes('orgadmin')
    ) return 'admin'
    return 'admin'
}

export function getRoleHomePath(role: UserRole): string {
    if (role === 'superadmin') return '/dashboard'
    if (role === 'hr') return '/departments'
    if (role === 'techadmin') return '/tech-admin/access-points'
    if (role === 'employee') return '/guests'
    return '/hr/create'
}

export function getStoredRole(): UserRole {
    return normalizeRole(localStorage.getItem(USER_ROLE_KEY))
}

api.interceptors.request.use((config) => {
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        delete config.headers['Content-Type']
        delete config.headers['content-type']
    }
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Token ${token}`
    }
    return config
})

function extractErrorMessage(val: unknown): string | null {
    if (typeof val === 'string' && val.trim()) {
        const message = val.trim()
        if (/^<!doctype html/i.test(message) || /^<html/i.test(message) || /<body[\s>]/i.test(message)) {
            return null
        }
        return message
    }
    if (Array.isArray(val) && val.length > 0) {
        for (const item of val) {
            const msg = extractErrorMessage(item)
            if (msg) return msg
        }
        return null
    }
    if (val && typeof val === 'object') {
        const obj = val as Record<string, unknown>
        for (const key of ['detail', 'message', 'error', 'non_field_errors', 'errors']) {
            if (key in obj) {
                const msg = extractErrorMessage(obj[key])
                if (msg) return msg
            }
        }
        for (const [key, value] of Object.entries(obj)) {
            if (key === 'success' || typeof value === 'boolean' || typeof value === 'number') {
                continue
            }
            const msg = extractErrorMessage(value)
            if (msg) return msg
        }
    }
    return null
}

export function getApiError(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
        const extracted = extractErrorMessage(err.response?.data)
        if (extracted) return extracted
    }
    return fallback
}