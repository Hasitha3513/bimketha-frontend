// Inspect source constants only. Never open browser storage or read customer files.
import {items, categories} from '../src/features/catalog/defaults.ts'
const rows = [
  ['Scope', 'Product', 'Category', 'Pack', 'Display LKR', 'Demo image'],
  ...items.map(item => ['Demo only',item.name[0],categories[item.cat][0],item.size,item.price,item.img]),
]
for (const row of rows) {
  console.log(row.map(value => '"' + String(value).replaceAll('"','""') + '"').join(','))
}
