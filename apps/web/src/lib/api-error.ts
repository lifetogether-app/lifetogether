/** The API answered, but not with success. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`The API answered ${status}`)
    this.status = status
  }
}

export const hasStatus = (error: unknown, status: number) =>
  error instanceof ApiError && error.status === status
