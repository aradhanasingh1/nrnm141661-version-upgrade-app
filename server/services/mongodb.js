const { MongoClient } = require("mongodb");

const uri = "mongodb://localhost:27017"; // or your real URI
const client = new MongoClient(uri);

let db;

async function connect() {
  if (!db) {
    await client.connect();
    db = client.db("your_db_name"); // change if needed
    console.log("MongoDB connected");
  }
  return db;
}

module.exports = { connect };
