const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false // Never return password hash by default
    },
    phone: {
      type: String,
      trim: true
    },
    role: {
      type: String,
      enum: ['customer', 'agent', 'admin'],
      default: 'customer'
    }
  },
  { timestamps: true }
);

// Model name 'Customer' creates/uses the 'customers' collection
const Customer = mongoose.model('Customer', customerSchema);

module.exports = Customer;
