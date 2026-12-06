interface ApiErrorShape {
  data?: {
    message?: string
  }
  error?: string
}

export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null) {
    const apiError = error as ApiErrorShape

    if (
      apiError.data &&
      typeof apiError.data.message === 'string' &&
      apiError.data.message
    ) {
      return apiError.data.message
    }

    if (typeof apiError.error === 'string' && apiError.error) {
      return apiError.error
    }
  }

  return fallback
}
