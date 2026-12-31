import * as Yup from 'yup'

export interface FormFieldOption {
  label: string
  value: string
}

export interface FormFieldConfig {
  name: string
  type: string
  label: string
  placeholder?: string
  options?: FormFieldOption[]
  accept?: string
  allowWebcam?: boolean
  fullWidth?: boolean
  validation?: Yup.AnySchema
}

export function buildValidationSchema(
  fields: Record<string, FormFieldConfig>
) {
  const shape: Record<string, Yup.AnySchema> = {}
  for (const field of Object.values(fields)) {
    if (field.validation) {
      shape[field.name] = field.validation
    }
  }
  return Yup.object().shape(shape)
}

export async function validateWithSchema(
  schema: Yup.AnyObjectSchema,
  values: Record<string, unknown>
): Promise<Record<string, string>> {
  try {
    await schema.validate(values, { abortEarly: false })
    return {}
  } catch (err) {
    if (err instanceof Yup.ValidationError) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of err.inner) {
        if (issue.path && !fieldErrors[issue.path]) {
          fieldErrors[issue.path] = issue.message
        }
      }
      if (Object.keys(fieldErrors).length === 0 && err.path) {
        fieldErrors[err.path] = err.message
      }
      return fieldErrors
    }
    throw err
  }
}
