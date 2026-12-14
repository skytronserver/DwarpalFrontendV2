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

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    if (token) {
        config.headers.Authorization = `Token ${token}`
    }
    return config
})

export function getApiError(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data
        if (typeof data === 'string') return data
        if (data?.detail) return String(data.detail)
        if (data?.message) return String(data.message)
        if (data && typeof data === 'object') {
            const firstValue = Object.values(data)[0]
            if (Array.isArray(firstValue) && firstValue.length > 0) {
                return String(firstValue[0])
            }
        }
    }
    return fallback
}