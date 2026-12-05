export class ThemongolzApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code = 'REQUEST_FAILED',
    public readonly traceId = '',
  ) {
    super(message);
    this.name = 'ThemongolzApiError';
  }
}
