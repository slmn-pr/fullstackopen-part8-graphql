const mongoose = require("mongoose");

const authorSchema = new mongoose.Schema({
  name: { type: String, minLength: 4, required: true },
  born: Number,
});

const Author = mongoose.model("Author", authorSchema);

module.exports = Author;
