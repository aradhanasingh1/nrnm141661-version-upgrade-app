const express = require("express");
const { connect } = require("../services/mongodb");
const { ObjectId } = require("mongodb");

const router = express.Router();

/**
 * ===============================
 * GET all applications OR single
 * ===============================
 */
router.get("/", async (req, res) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    // Get single application by id
    if (req.query.id) {
      const app = await appsCollection.findOne({
        _id: new ObjectId(req.query.id),
      });

      if (!app) {
        return res.status(404).json({ error: "Application not found" });
      }

      return res.json(app);
    }

    // Get all applications
    const apps = await appsCollection.find({}).toArray();
    res.json(apps);

  } catch (err) {
    console.error("Error fetching applications:", err);
    res.status(500).json({ error: "Server error" });
  }
});


/**
 * ===============================
 * CREATE application
 * ===============================
 */
router.post("/", async (req, res) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const newApp = {
      ...req.body,
      currentStage: req.body.currentStage || "Info",
      currentStatus: req.body.currentStatus || "Pending",
      createdAt: new Date(),
    };

    const result = await appsCollection.insertOne(newApp);

    res.status(201).json({
      message: "Application created successfully",
      insertedId: result.insertedId,
    });

  } catch (err) {
    console.error("Error creating application:", err);
    res.status(500).json({ error: "Server error" });
  }
});


/**
 * ===============================
 * UPDATE full application
 * ===============================
 */
router.put("/:id", async (req, res) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const result = await appsCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: req.body }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    res.json({ message: "Application updated successfully" });

  } catch (err) {
    console.error("Error updating application:", err);
    res.status(500).json({ error: "Server error" });
  }
});


/**
 * ===============================
 * UPDATE stage + status only
 * ===============================
 */
router.patch("/:id/stage", async (req, res) => {
  try {
    const db = await connect();
    const appsCollection = db.collection("applications");

    const { currentStage, currentStatus } = req.body;

    const result = await appsCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          currentStage,
          currentStatus,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Application not found" });
    }

    res.json({ message: "Stage updated successfully" });

  } catch (err) {
    console.error("Error updating stage:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
