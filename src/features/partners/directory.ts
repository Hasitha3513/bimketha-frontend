import { read } from '../../shared/storage.ts'
export type Outlet = {
  id: string
  owner: string
  name: string
  active: boolean
  paused?: boolean
  staff: string[]
}
export const outlets = () => read<Outlet[]>('outlets', [])
type FollowUp = { at: number; due: string; phase: string; note: string }
type Lead = { history?: FollowUp[]; id: string; name: string; due: string; phase: string; note: string }
export const leads = (owner: string) => read<Lead[]>('leads.' + owner, [])
