import SavedSimulation from '../src/models/SavedSimulation.js'

// Test-only persistence double. Retain actual document validation and query predicates.
export function simulationStore() {
  const rows = new Map()
  function matches(filter) {
    if (!filter.userId) throw Error('Missing owner scope')
    return [...rows.values()].filter(row => Object.entries(filter).every(([key, value]) =>
      value instanceof RegExp ? value.test(row[key]) : String(row[key]) === String(value)))
  }

  async function persist(doc) {
    await doc.validate()
    doc.createdAt ??= new Date()
    doc.updatedAt = new Date()
    rows.set(doc.id, doc.toObject())
    return doc
  }

  return {
    create: data => persist(new SavedSimulation(data)),
    countDocuments: filter => matches(filter).length,
    find(filter) {
      let results = matches(filter)
      return {
        sort(fields) {
          results.sort((a, b) => {
            for (const [field, direction] of Object.entries(fields)) {
              if (a[field] < b[field]) return -direction
              if (a[field] > b[field]) return direction
            }
            return 0
          })
          return this
        },
        skip(n) { results = results.slice(n); return this },
        limit(n) { results = results.slice(0, n); return this },
        lean() { return results },
      }
    },
    findOne(filter) {
      const [row] = matches(filter)
      if (!row) return null
      const doc = SavedSimulation.hydrate(row)
      doc.save = () => {
        if (!row.userId.equals(filter.userId) ||
            !(doc.$where?.userId instanceof row.userId.constructor) ||
            !row.userId.equals(doc.$where.userId)) throw Error('Unscoped write')
        return persist(doc)
      }
      return doc
    },
    deleteOne(filter) {
      const [row] = matches(filter)
      return { deletedCount: row && rows.delete(String(row._id)) ? 1 : 0 }
    },
  }
}
