import { MongoClient, Db } from "mongodb";

const uri: string = "mongodb://localhost:27017"; // change if needed

// ✅ Add options here
const client: MongoClient = new MongoClient(uri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

let db: Db | null = null;

export async function connect(): Promise<Db> {
  if (!db) {
    await client.connect();
    db = client.db("your_db_name"); // change if needed
    console.log("MongoDB connected");
  }

  return db;
}
