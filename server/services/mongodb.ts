import { MongoClient, Db } from 'mongodb'

const url = 'mongodb://localhost:27017'
const dbName = 'legacy_app2'

let db: Db | null = null

export async function connect(): Promise<Db> {
  if (db) return db

  const client = await MongoClient.connect(url, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  } as any)

  db = client.db(dbName)
  return db
}
