import * as Yup from 'yup'
import { buildValidationSchema, type FormFieldConfig } from './formUtils'

export const organizationInitials = {
  company_name: '',
  contact_email: '',
  contact_phone: '',
  address: '',
  gst_number: '',
  gst_file: null as File | null,
  latitude: '',
  longitude: '',
}

export const organizationFormFields: Record<string, FormFieldConfig> = {
  company_name: {
    name: 'company_name',
    type: 'text',
    label: 'Company Name',
    placeholder: 'ABC Technologies Pvt Ltd',
    validation: Yup.string().trim().required('Company Name is required'),
  },
  contact_email: {
    name: 'contact_email',
    type: 'email',
    label: 'Contact Email',
    placeholder: 'abc@example.com',
    validation: Yup.string()
      .trim()
      .email('Enter a valid email address')
      .required('Contact Email is required'),
  },
  contact_phone: {
    name: 'contact_phone',
    type: 'tel',
    label: 'Contact Phone',
    placeholder: '9876543210',
    validation: Yup.string()
      .trim()
      .matches(/^\d{10}$/, 'Enter a valid 10-digit phone number')
      .required('Contact Phone is required'),
  },
  address: {
    name: 'address',
    type: 'text',
    label: 'Address',
    placeholder: 'Guwahati, Assam, India',
    fullWidth: true,
    validation: Yup.string().trim().required('Address is required'),
  },
  gst_number: {
    name: 'gst_number',
    type: 'text',
    label: 'GST Number',
    placeholder: '18ABCDE1234F1Z5',
    validation: Yup.string()
      .trim()
      .matches(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i,
        'Enter a valid 15-character GST number'
      )
      .required('GST Number is required'),
  },
  gst_file: {
    name: 'gst_file',
    type: 'file',
    label: 'GST Document',
    validation: Yup.mixed().nullable(),
  },
  latitude: {
    name: 'latitude',
    type: 'text',
    label: 'Latitude',
    placeholder: '26.1445',
    validation: Yup.string()
      .trim()
      .test(
        'valid-lat',
        'Latitude must be between -90 and 90',
        (val) => {
          if (!val) return false
          const num = Number(val)
          return !Number.isNaN(num) && num >= -90 && num <= 90
        }
      )
      .required('Latitude is required'),
  },
  longitude: {
    name: 'longitude',
    type: 'text',
    label: 'Longitude',
    placeholder: '91.7362',
    validation: Yup.string()
      .trim()
      .test(
        'valid-lng',
        'Longitude must be between -180 and 180',
        (val) => {
          if (!val) return false
          const num = Number(val)
          return !Number.isNaN(num) && num >= -180 && num <= 180
        }
      )
      .required('Longitude is required'),
  },
}

export const organizationValidationSchema = buildValidationSchema(
  organizationFormFields
)
