require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    // Seed 3+ hubs (including 1 non-operational hub) if hubs are empty
    const existingHubs = await Hub.countDocuments();
    if (existingHubs === 0) {
      await Hub.insertMany([
        {
          name: 'Anand Central Hub',
          city: 'Anand',
          pincode: '388001',
          isOperational: true
        },
        {
          name: 'Ahmedabad Express Hub',
          city: 'Ahmedabad',
          pincode: '380001',
          isOperational: true
        },
        {
          name: 'Surat Ring Road Hub',
          city: 'Surat',
          pincode: '395002',
          isOperational: true
        },
        {
          name: 'Vadodara Maintenance Hub',
          city: 'Vadodara',
          pincode: '390001',
          isOperational: false
        }
      ]);
      console.log('Seeded 4 hubs (1 non-operational)');
    } else {
      console.log(`Hubs already exist (${existingHubs}), skipping hub seed`);
    }

    // Seed a default agent account directly in MongoDB (per Task 3 hint)
    const agentEmail = 'agent@swiftparcel.com';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('agent123', salt);
      await Customer.create({
        name: 'SwiftParcel Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent'
      });
      console.log('Seeded agent account: agent@swiftparcel.com / agent123');
    } else {
      console.log('Agent account already exists, skipping agent seed');
    }

    // Seed a default admin account directly in MongoDB
    const adminEmail = 'admin@swiftparcel.com';
    const existingAdmin = await Customer.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      await Customer.create({
        name: 'SwiftParcel Admin',
        email: adminEmail,
        password: hashedPassword,
        phone: '9876500000',
        role: 'admin'
      });
      console.log('Seeded admin account: admin@swiftparcel.com / admin123');
    } else {
      console.log('Admin account already exists, skipping admin seed');
    }

    await mongoose.disconnect();
    console.log('Seeding complete');
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
}

seedDatabase();
