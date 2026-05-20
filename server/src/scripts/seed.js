import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { Product } from "../models/Product.js";

dotenv.config();

const assignmentServices = [
  {
    name: "Essay Writing Support",
    description:
      "Professional support for argumentative and analytical essays with proper citation formatting.",
    price: 35,
    stock: 100,
    category: "Essay"
  },
  {
    name: "Research Proposal Assistance",
    description:
      "Structured proposal writing support including problem statement, objectives, and methodology.",
    price: 45,
    stock: 100,
    category: "Research"
  },
  {
    name: "Dissertation Chapter Drafting",
    description:
      "Guided drafting for dissertation chapters with academic tone and plagiarism-aware writing.",
    price: 80,
    stock: 100,
    category: "Dissertation"
  },
  {
    name: "Case Study Analysis",
    description:
      "Detailed case study analysis with theory application, insights, and actionable recommendations.",
    price: 50,
    stock: 100,
    category: "Case Study"
  },
  {
    name: "Software Engineering Assignment Help",
    description:
      "Support for software lifecycle documents, UML diagrams, and implementation reports for IT modules.",
    price: 60,
    stock: 120,
    category: "IT"
  },
  {
    name: "Web Development Project Documentation",
    description:
      "Academic documentation for frontend/backend projects including architecture, API references, and testing notes.",
    price: 55,
    stock: 120,
    category: "IT"
  },
  {
    name: "Data Science Report & Notebook Support",
    description:
      "Guided support for EDA, model evaluation, and clear interpretation of data science findings.",
    price: 70,
    stock: 90,
    category: "Data Science"
  },
  {
    name: "Machine Learning Model Assignment",
    description:
      "End-to-end support for machine learning coursework with feature engineering and performance metrics.",
    price: 75,
    stock: 90,
    category: "Data Science"
  },
  {
    name: "Cybersecurity Risk Assessment Report",
    description:
      "Structured cybersecurity assignments including threat modeling, vulnerability analysis, and mitigation planning.",
    price: 78,
    stock: 80,
    category: "Cybersecurity"
  },
  {
    name: "Cloud Computing Case Assignment",
    description:
      "Assistance with cloud architecture case studies covering AWS/Azure design decisions and cost analysis.",
    price: 72,
    stock: 85,
    category: "Cloud Computing"
  },
  {
    name: "Business Strategy Assignment",
    description:
      "Professional writing support for business strategy, SWOT, PESTLE, and market entry evaluations.",
    price: 52,
    stock: 140,
    category: "Business"
  },
  {
    name: "Finance & Accounting Problem Set Support",
    description:
      "Step-by-step help for financial analysis, ratio interpretation, and accounting-based coursework.",
    price: 58,
    stock: 130,
    category: "Finance"
  },
  {
    name: "Law Case Brief & Legal Research",
    description:
      "Academic legal writing support for case briefs, precedent analysis, and legal referencing styles.",
    price: 68,
    stock: 70,
    category: "Law"
  },
  {
    name: "Nursing Evidence-Based Practice Assignment",
    description:
      "Healthcare assignment support focused on evidence-based practice summaries and care-plan rationale.",
    price: 62,
    stock: 90,
    category: "Healthcare"
  },
  {
    name: "Civil Engineering Design Report",
    description:
      "Technical writing support for civil engineering reports with calculations, design assumptions, and conclusions.",
    price: 82,
    stock: 75,
    category: "Engineering"
  },
  {
    name: "Electrical Systems Analysis Assignment",
    description:
      "Support for circuit/system analysis assignments with method explanation and result interpretation.",
    price: 79,
    stock: 75,
    category: "Engineering"
  },
  {
    name: "Psychology Literature Review",
    description:
      "Comprehensive literature review writing for psychology modules with thematic synthesis and APA style.",
    price: 57,
    stock: 95,
    category: "Psychology"
  },
  {
    name: "Economics Data Interpretation Assignment",
    description:
      "Academic support for macro/microeconomics assignments involving models, graphs, and policy evaluation.",
    price: 59,
    stock: 110,
    category: "Economics"
  }
];

const seed = async () => {
  await connectDB();

  await Product.deleteMany({});

  const existingAdmin = await User.findOne({ email: "admin@assignpro.com" });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash("Admin@123", 10);
    await User.create({
      name: "Admin",
      email: "admin@assignpro.com",
      password: hashedPassword,
      role: "ADMIN"
    });
  }

  await Product.insertMany(assignmentServices);
  console.log("Seed complete");
  console.log("Admin login: admin@assignpro.com / Admin@123");

  await mongoose.connection.close();
};

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.connection.close();
  process.exit(1);
});
