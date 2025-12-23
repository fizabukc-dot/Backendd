const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { ComplaintSchema, UserSchema, AssignedComplaint, MessageSchema } = require("./Schema");

const app = express();
const PORT = 8000;

app.use(express.json());
app.use(cors());

mongoose.connect("mongodb+srv://fizabukcproject:project123@cluster0.zcumyxg.mongodb.net/")
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch((err) => console.error("❌ Connection Error:", err));

// --- 1. AUTHENTICATION ---

app.post("/SignUp", async (req, res) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const existing = await UserSchema.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already registered" });

    const user = new UserSchema({ ...req.body, email });
    res.status(201).json(await user.save());
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post("/Login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await UserSchema.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.password !== password) return res.status(401).json({ message: "Invalid password" });
    res.json(user);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// --- 2. USER MANAGEMENT ---

app.get("/AgentUsers", async (req, res) => {
  try {
    const agents = await UserSchema.find({ userType: 'Agent' });
    res.json(agents);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put("/user/:id", async (req, res) => {
  try {
    const updated = await UserSchema.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.delete("/user/:id", async (req, res) => {
  try {
    await UserSchema.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- 3. COMPLAINTS & ASSIGNMENTS (The Bug Fix) ---

app.post("/Complaint/:userId", async (req, res) => {
  try {
    const complaint = new ComplaintSchema({
      ...req.body,
      userId: req.params.userId,
      status: 'Unassigned' 
    });
    res.status(201).json(await complaint.save());
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post("/assignedComplaints", async (req, res) => {
  try {
    const { agentId, complaintId, agentName } = req.body;

    // Force IDs to String to prevent find() failures on Agent Dashboard
    const aId = agentId.toString();
    const cId = complaintId.toString();

    // 1. Create or Update the assignment
    const assigned = await AssignedComplaint.findOneAndUpdate(
        { complaintId: cId }, 
        { agentId: aId, complaintId: cId, agentName, status: 'pending' },
        { upsert: true, new: true }
    );

    // 2. Sync the status back to the main complaint record
    await ComplaintSchema.findByIdAndUpdate(cId, { status: 'pending' });

    res.status(201).json(assigned);
  } catch (error) {
    res.status(500).json({ error: "Assignment failed", details: error.message });
  }
});

app.get("/status/:userId", async (req, res) => {
  try {
    res.json(await ComplaintSchema.find({ userId: req.params.userId }));
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get("/status", async (req, res) => {
  try {
    res.json(await ComplaintSchema.find().lean());
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- 4. AGENT DASHBOARD ---

app.get("/allcomplaints/:agentId", async (req, res) => {
  try {
    // Ensure we search by String agentId
    const agentIdStr = req.params.agentId.toString();
    const assignments = await AssignedComplaint.find({ agentId: agentIdStr }).lean();
    
    const ids = assignments.map(a => a.complaintId);
    const details = await ComplaintSchema.find({ _id: { $in: ids } }).lean();

    const merged = assignments.map(a => {
      const d = details.find(x => x._id.toString() === a.complaintId.toString());
      if (!d) return null;
      // Pass complaint _id so Chat can find messages correctly
      return { ...d, _id: d._id, status: a.status, agentName: a.agentName };
    }).filter(item => item !== null);

    res.json(merged);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put("/complaintStatus/:id", async (req, res) => {
  try {
    const { status } = req.body; 
    const { id } = req.params; 
    await ComplaintSchema.findByIdAndUpdate(id, { status });
    await AssignedComplaint.findOneAndUpdate({ complaintId: id }, { status });
    res.status(200).json({ message: "Status updated" });
  } catch (error) { res.status(500).json({ error: "Update failed" }); }
});

// --- 5. CHAT SYSTEM ---

app.get("/messages/:complaintId", async (req, res) => {
  try {
    const msgs = await MessageSchema.find({ complaintId: req.params.complaintId }).sort({ createdAt: 1 });
    res.json(msgs);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/messages", async (req, res) => {
  try {
    const msg = new MessageSchema(req.body);
    res.json(await msg.save());
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));