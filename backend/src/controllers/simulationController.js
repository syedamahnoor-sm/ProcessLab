import { listOptions, simulationInput } from '../utils/simulationRequestValidation.js'

function summary(module, config) {
  switch (module) {
    case 'cpu-scheduling': return config.processes.length + ' processes'
    case 'memory-allocation': return config.blocks.length + ' blocks / ' + config.processes.length + ' processes'
    case 'page-replacement': return config.references.length + ' references / ' + config.frameCount + ' frames'
    case 'deadlock-avoidance': return config.processCount + ' processes / ' + config.resourceCount + ' resource types'
    case 'disk-scheduling': return config.queue.length + ' requests / head at ' + config.head
  }
}

function present(doc, detail = false) {
  const { title, module, algorithm, configuration, schemaVersion, createdAt, updatedAt } = doc
  return {
    id: String(doc._id), title, module, algorithm, schemaVersion, createdAt, updatedAt,
    ...(detail ? { configuration } : { summary: schemaVersion === 1 ? summary(module, configuration) : 'Unsupported version' }),
  }
}

const invalid = res => res.status(400).json({ error: 'Invalid simulation or query.' })
const missing = res => res.status(404).json({ error: 'Simulation not found.' })
const owned = req => ({ _id: req.params.id, userId: req.user.id })

export function simulationController(records) {
  async function create(req, res) {
    const input = simulationInput(req.body)
    if (!input) return invalid(res)
    const doc = await records.create({ ...input, userId: req.user.id })
    res.status(201).json({ simulation: present(doc, true) })
  }

  async function list(req, res) {
    const options = listOptions(req.query)
    if (!options) return invalid(res)
    const { filter, sort, page, limit } = options
    const match = { ...filter, userId: req.user.id }
    const [total, rows] = await Promise.all([
      records.countDocuments(match),
      records.find(match).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    ])
    res.json({
      simulations: rows.map(row => present(row)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  }

  async function get(req, res) {
    const doc = await records.findOne(owned(req))
    if (!doc) return missing(res)
    res.json({ simulation: present(doc, true) })
  }

  async function update(req, res) {
    const doc = await records.findOne(owned(req))
    if (!doc) return missing(res)
    const input = simulationInput(req.body, doc)
    if (!input || doc.schemaVersion !== 1) return invalid(res)
    doc.title = input.title
    if ('algorithm' in req.body || 'configuration' in req.body) {
      // Write the validated pair together even if only one member changed.
      doc.algorithm = input.algorithm
      doc.configuration = input.configuration
      doc.markModified('algorithm')
      doc.markModified('configuration')
    }
    // Document.save() passes $where through without query casting.
    doc.$where = { userId: doc.userId }
    try {
      await doc.save()
    } catch (error) {
      if (error.name === 'DocumentNotFoundError') return missing(res)
      throw error
    }
    res.json({ simulation: present(doc, true) })
  }

  async function remove(req, res) {
    const result = await records.deleteOne(owned(req))
    if (!result.deletedCount) return missing(res)
    res.json({ deleted: true })
  }

  return { create, list, get, update, remove }
}
