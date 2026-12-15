import { api } from './api'

//login
export interface LoginRequest {
    phone_number: string
    password: string
}

export interface LoginResponse {
    challenge_id: string
}

export async function loginRequestOtp(
    payload: LoginRequest
): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login/', payload)
    return data
}


// OTP
export interface VerifyOtpRequest {
    otp: string
}

export interface VerifyOtpResponse {
    token?: string
    access?: string
    access_token?: string
    auth_token?: string
    role?: string
    user?: {
        role?: string
        is_superuser?: boolean
    }
}

export async function verifyLoginOtp(
    challengeId: string,
    payload: VerifyOtpRequest
): Promise<VerifyOtpResponse> {
    const { data } = await api.post<VerifyOtpResponse>(
        `/auth/verify-otp/${challengeId}/`,
        payload
    )
    return data
}