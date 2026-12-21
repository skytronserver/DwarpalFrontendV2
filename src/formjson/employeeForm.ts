import * as Yup from 'yup'

export const genderOptions = [
    { label: 'Male', value: 'male' },
    { label: 'Female', value: 'female' },
    { label: 'Other', value: 'other' },
    { label: 'Prefer not to say', value: 'prefer_not_to_say' },
]

export const employmentTypeOptions = [
    { label: 'Permanent', value: 'permanent' },
    { label: 'Temporary', value: 'temporary' },
    { label: 'Contract', value: 'contract' },
    { label: 'Intern', value: 'intern' },
]

export const idTypeOptions = [
    { label: 'PAN', value: 'PAN' },
    { label: 'Aadhaar', value: 'AADHAAR' },
    { label: 'Passport', value: 'PASSPORT' },
    { label: 'Voter ID', value: 'VOTER_ID' },
    { label: 'Driving Licence', value: 'DRIVING_LICENCE' },
    { label: 'Other', value: 'OTHER' },
]

export const employeeInitials = {
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    confirm_password: '',
    date_of_birth: '',
    gender: 'male',
    residential_address: '',
    employee_code: '',
    joining_date: '',
    employment_type: 'permanent',
    duration: '',
    department: '',
    section: '',
    designation: '',
    id_type: 'PAN',
    id_verification_number: '',
    profile_image: null as File | null,
    id_verification_file: null as File | null,
}

const baseEmployeeRules = {
    first_name: Yup.string().trim().required('First Name is required'),
    last_name: Yup.string().trim().required('Last Name is required'),
    email: Yup.string()
        .trim()
        .email('Enter a valid email address')
        .required('Email is required'),
    phone_number: Yup.string()
        .trim()
        .matches(/^\+?\d{10,15}$/, 'Enter a valid phone number (e.g. 9876543210 or +916000000005)')
        .required('Phone Number is required'),
    date_of_birth: Yup.string().required('Date of Birth is required'),
    gender: Yup.string()
        .oneOf(['male', 'female', 'other', 'prefer_not_to_say'])
        .required('Gender is required'),
    residential_address: Yup.string()
        .trim()
        .required('Residential Address is required'),
    employee_code: Yup.string().trim().required('Employee Code is required'),
    joining_date: Yup.string().required('Joining Date is required'),
    employment_type: Yup.string()
        .oneOf(['permanent', 'temporary', 'contract', 'intern'])
        .required('Employment Type is required'),
    duration: Yup.string().trim().nullable(),
    department: Yup.string().required('Department is required'),
    section: Yup.string().nullable(),
    designation: Yup.string().required('Designation is required'),
    id_type: Yup.string()
        .oneOf(['PAN', 'AADHAAR', 'PASSPORT', 'VOTER_ID', 'DRIVING_LICENCE', 'OTHER'])
        .required('ID Type is required'),
    id_verification_number: Yup.string()
        .trim()
        .required('ID Verification Number is required'),
    profile_image: Yup.mixed().nullable(),
    id_verification_file: Yup.mixed().nullable(),
}

// Create requires password, confirm_password, duration, and verification files
export const employeeCreateSchema = Yup.object().shape({
    ...baseEmployeeRules,
    password: Yup.string()
        .min(8, 'Password must be at least 8 characters')
        .required('Password is required'),
    confirm_password: Yup.string()
        .oneOf([Yup.ref('password')], 'Passwords do not match')
        .required('Confirm Password is required'),
    duration: Yup.string().trim().required('Duration is required'),
    profile_image: Yup.mixed().required('Profile Image is required'),
    id_verification_file: Yup.mixed().required('ID Document is required'),
})

// Update does not require password fields
export const employeeUpdateSchema = Yup.object().shape(baseEmployeeRules)