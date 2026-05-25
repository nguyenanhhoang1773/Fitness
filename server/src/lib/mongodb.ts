import mongoose from 'mongoose'
import { Resolver } from 'dns/promises'

async function buildDirectUri(srvUri: string): Promise<string> {
  // Parse mongodb+srv://user:pass@host/db
  const match = srvUri.match(/^mongodb\+srv:\/\/([^:]+):([^@]+)@([^/?]+)(.*)$/)
  if (!match) return srvUri

  const [, user, pass, host, rest] = match
  const dbPart = rest.split('?')[0] ?? ''

  const resolver = new Resolver()
  resolver.setServers(['8.8.8.8', '1.1.1.1'])

  const [srvRecords, txtRecords] = await Promise.all([
    resolver.resolveSrv(`_mongodb._tcp.${host}`),
    resolver.resolveTxt(host).catch(() => [] as string[][]),
  ])

  const hosts = srvRecords.map(r => `${r.name}:${r.port}`).join(',')

  // TXT record contains options like replicaSet=atlas-xxx&authSource=admin
  const txtOptions = txtRecords.flat().join('&')
  // Merge options, avoid duplicates
  const baseParams = new URLSearchParams('tls=true')
  if (txtOptions) {
    new URLSearchParams(txtOptions).forEach((v, k) => baseParams.set(k, v))
  }
  if (!baseParams.has('authSource')) baseParams.set('authSource', 'admin')

  return `mongodb://${user}:${pass}@${hosts}${dbPart}?${baseParams.toString()}`
}

export async function connectDB() {
  const srvUri = process.env.MONGODB_URI!
  let uri = srvUri

  if (srvUri.startsWith('mongodb+srv://')) {
    console.log('Resolving SRV via external DNS...')
    uri = await buildDirectUri(srvUri)
  }

  await mongoose.connect(uri, { dbName: 'FitnessApp' })
  console.log('MongoDB connected')
}
