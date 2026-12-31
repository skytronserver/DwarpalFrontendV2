import * as Yup from 'yup'
import { buildValidationSchema, type FormFieldConfig } from './formUtils'

export const orgAdminInitials = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  password: '',
  confirm_password: '',
  profile_image: null as File | null,
}

export const orgAdminFormFields: Record<string, FormFieldConfig> = {
  first_name: {
    name: 'first_name',
    type: 'text',
    label: 'First Name',
    placeholder: 'Another',
    validation: Yup.string().trim().required('First Name is required'),
  },
  last_name: {
    name: 'last_name',
    type: 'text',
    label: 'Last Name',
    placeholder: 'Admin',
    validation: Yup.string().trim().required('Last Name is required'),
  },
  email: {
    name: 'email',
    type: 'email',
    label: 'Email',
    placeholder: 'anotheradmin@example.com',
    validation: Yup.string()
      .trim()
      .email('Enter a valid email address')
      .required('Email is required'),
  },
  phone_number: {
    name: 'phone_number',
    type: 'tel',
    label: 'Phone Number',
    placeholder: '9876543212',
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
  profile_image: {
    name: 'profile_image',
    type: 'file',
    label: 'Profile Image',
    accept: 'image/*',
    allowWebcam: true,
    fullWidth: true,
    validation: Yup.mixed().nullable(),
  },
}

export const orgAdminValidationSchema =
  buildValidationSchema(orgAdminFormFields)
