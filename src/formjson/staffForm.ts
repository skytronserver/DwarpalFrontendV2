import * as Yup from 'yup'
import { buildValidationSchema, type FormFieldConfig } from './formUtils'

export const staffIdTypeOptions = [
    { label: 'Aadhaar', value: 'AADHAAR' },
    { label: 'PAN', value: 'PAN' },
    { label: 'Driving Licence', value: 'DRIVING_LICENCE' },
    { label: 'Passport', value: 'PASSPORT' },
    { label: 'Voter ID', value: 'VOTER_ID' },
]

export const staffInitials = {
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    confirm_password: '',
    profile_image: null as File | null,
    id_type: 'PAN',
    id_verification_number: '',
    id_verification_file: null as File | null,
}

export const staffFormFields: Record<string, FormFieldConfig> = {
    first_name: {
        name: 'first_name',
        type: 'text',
        label: 'First Name',
        placeholder: 'TEST HR',
        validation: Yup.string().trim().required('First Name is required'),
    },
    last_name: {
        name: 'last_name',
        type: 'text',
        label: 'Last Name',
        placeholder: 'HR',
        validation: Yup.string().trim().required('Last Name is required'),
    },
    email: {
        name: 'email',
        type: 'email',
        label: 'Email',
        placeholder: 'hrtest@gmail.com',
        validation: Yup.string()
            .trim()
            .email('Enter a valid email address')
            .required('Email is required'),
    },
    phone_number: {
        name: 'phone_number',
        type: 'tel',
        label: 'Phone Number',
        placeholder: '6000000003',
        validation: Yup.string()
            .trim()
            .matches(/^\d{10}$/, 'Enter a valid 10-digit phone number')
            .required('Phone Number is required'),
    },
    password: {
        name: 'password',
        type: 'password',
        label: 'Password',
        placeholder: 'Enter password',
        validation: Yup.string()
            .min(8, 'Password must be at least 8 characters')
            .required('Password is required'),
    },
    confirm_password: {
        name: 'confirm_password',
        type: 'password',
        label: 'Confirm Password',
        placeholder: 'Confirm password',
        validation: Yup.string()
            .oneOf([Yup.ref('password')], 'Passwords do not match')
            .required('Confirm Password is required'),
    },
    id_type: {
        name: 'id_type',
        type: 'select',
        label: 'ID Type',
        options: staffIdTypeOptions,
        validation: Yup.string()
            .oneOf(['AADHAAR', 'PAN', 'DRIVING_LICENCE', 'PASSPORT', 'VOTER_ID'])
            .required('ID Type is required'),
    },
    id_verification_number: {
        name: 'id_verification_number',
        type: 'text',
        label: 'ID Verification Number',
        placeholder: 'XCZ4452026',
        validation: Yup.string()
            .trim()
            .required('ID Verification Number is required'),
    },
    profile_image: {
        name: 'profile_image',
        type: 'file',
        label: 'Profile Image',
        accept: 'image/*',
        allowWebcam: true,
        validation: Yup.mixed().nullable(),
    },
    id_verification_file: {
        name: 'id_verification_file',
        type: 'file',
        label: 'ID Verification Document',
        validation: Yup.mixed().nullable(),
    },
}

export const staffValidationSchema = buildValidationSchema(staffFormFields)