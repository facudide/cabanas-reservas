const mongoose = require("mongoose");

const connectDB = () => {
  if (!process.env.MONGODB_URI) {
    const error = new Error("Falta MONGODB_URI en el .env");
    return Promise.reject(error);
  }
  return mongoose.connect(process.env.MONGODB_URI);
};

module.exports = { connectDB };
