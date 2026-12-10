const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
  title: { type: String, minLength: 5, required: true, unique: true },
  published: { type: Number, required: true },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Author",
  },
  genres: { type: [String], required: true },
});

const Book = mongoose.model("Book", bookSchema);

module.exports = Book;
