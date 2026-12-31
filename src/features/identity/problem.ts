import { ApiError } from '../../shared/api'
export function problem(error:unknown) {
  if(!(error instanceof ApiError)) return 'Unable to connect.'
  if(error.status===429)return 'Please wait before requesting another code.'
  if(error.status===503)return 'Delivery unavailable. Try again later.'
  return error.message
}
