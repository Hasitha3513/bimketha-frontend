import { agent } from './agent.ts'
import { franchise } from './franchise.ts'
import { pos } from './pos.ts'
import { packaging } from './packaging.ts'
import { warehouse } from './warehouse.ts'
import { distribution } from './distribution.ts'
import { delivery } from './delivery.ts'
import { office } from './office.ts'
import { finance } from './finance.ts'
import { marketing } from './marketing.ts'
import { governance } from './governance.ts'
import { type Policy } from './checks.ts'
export const policies: Readonly<Record<string, Policy>> = Object.freeze({
  ...agent,
  ...franchise,
  ...pos,
  ...packaging,
  ...warehouse,
  ...distribution,
  ...delivery,
  ...office,
  ...finance,
  ...marketing,
  ...governance,
})
