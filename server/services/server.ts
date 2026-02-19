import express, { Request, Response } from "express";
import next from "next";
import bodyParser from "body-parser";
import { connect } from "./mongodb";

// Routers
import applicationsRouter from "../routes/applications";
import authRouter from "../routes/auth";   // <-- add this line

const dev: boolean = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();

  server.use(bodyParser.json());

  // ✅ Mount routers
  server.use("/api/applications", applicationsRouter);
  server.use("/api/auth", authRouter);     // <-- mount here

  // Let Next handle everything else
  server.all("*", (req: Request, res: Response) => handle(req, res));

  server.listen(3000, () => {
    console.log("> Ready on http://localhost:3000");
  });
});
