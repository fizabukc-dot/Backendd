const mongoose = require("mongoose");

// User Schema: Stores Admin, Agent, and Ordinary User data
const userSchema = mongoose.Schema({
  name: { type: String, required: 'Name is required' },
  email: { type: String, required: 'Email is required', unique: true },
  password: { type: String, required: 'Password is required' },
  phone: { type: Number, required: 'Phone is required' }, 
  userType: { type: String, required: 'UserType is required' },
}, { timestamps: true });

const UserSchema = mongoose.model("user_Schema", userSchema);

// Complaint Schema: Stores the master record for every user complaint
const complaintSchema = mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "user_Schema" },
  name: { type: String, required: true },
  address: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  pincode: { type: Number, required: true }, 
  comment: { type: String, required: true },
  status: { type: String, default: 'pending' }, // Added default
});

const ComplaintSchema = mongoose.model("complaint_schema", complaintSchema);

// Assigned Complaint Schema: Links a specific agent to a specific complaint
const assignedComplaint = mongoose.Schema({
  agentId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "user_Schema" },
  complaintId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "complaint_schema" },
  status: { type: String, default: 'pending' }, // Synchronized status
  agentName: { type: String, required: true },
});

const AssignedComplaint = mongoose.model("assigned_complaint", assignedComplaint);

// Message Schema: Handles chat logs between users and agents
const messageSchema = new mongoose.Schema({
  name: { type: String, required: 'name is required' },
  message: { type: String, required: 'message is required' },
  complaintId: { type: mongoose.Schema.Types.ObjectId, ref: "complaint_schema" }
}, { timestamps: true });

const MessageSchema = mongoose.model('message', messageSchema);

module.exports = { UserSchema, ComplaintSchema, AssignedComplaint, MessageSchema };