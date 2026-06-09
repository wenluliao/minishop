require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");
const connectDB = require("./config/db");

const seedSales = async () => {
  await connectDB();

  const products = await Product.find();

  console.log(`Found ${products.length} products`);

  for (const product of products) {
    const randomSales = Math.floor(Math.random() * 200) + 5;
    await Product.findByIdAndUpdate(product._id, {
      $set: { sales: randomSales },
    });
    console.log(`  ${product.title}: ${randomSales} sales`);
  }

  console.log("Done! Sales data seeded.");
  process.exit(0);
};

seedSales().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
