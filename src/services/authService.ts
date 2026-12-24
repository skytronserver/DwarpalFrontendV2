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

export interface ChangePasswordPayload {
    current_password: string
    new_password: string
    confirm_password: string
}

export interface ForgotPasswordResponse {
    challenge_id: string
    message?: string
}

export interface ResetPasswordPayload {
    otp: string
    new_password: string
}

// 15B: Authenticated — change current user's password
export async function changePassword(
    payload: ChangePasswordPayload
): Promise<unknown> {
    const { data } = await api.post('/auth/change-password/', payload)
    return data
}

// 16D: Public — request password reset OTP by phone number
export async function forgotPassword(
    phone_number: string
): Promise<ForgotPasswordResponse> {
    const { data } = await api.post<ForgotPasswordResponse>(
        '/auth/forgot-password/',
        { phone_number }
    )
    return data
}

// 16E: Public — verify OTP & set a new password
export async function resetPassword(
    challengeId: string,
    payload: ResetPasswordPayload
): Promise<unknown> {
    const { data } = await api.post(
        `/auth/reset-password/${challengeId}/`,
        payload
    )
    return data
}