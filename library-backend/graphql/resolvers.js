const Book = require("../models/book");
const Author = require("../models/author");

const resolvers = {
  Query: {
    bookCount: async () => await Book.countDocuments({}),
    authorCount: async () => await Author.countDocuments({}),

    allBooks: async () => await Book.find({}).populate("author"),
    allAuthors: async () => await Author.find({}),
  },

  Mutation: {
    addBook: async (root, args) => {
      let author = await Author.findOne({ name: args.author });

      if (!author) {
        author = new Author({
          name: args.author,
        });

        await author.save();
      }

      const book = new Book({
        title: args.title,
        published: args.published,
        author: author._id,
        genres: args.genres,
      });

      const savedBook = await book.save();

      return savedBook.populate("author");
    },
    editAuthor: async (root, args) => {
      const updatedAuthor = await Author.findOneAndUpdate(
        { name: args.name },
        {
          born: args.setBornTo,
        },
        { returnDocument: "after" },
      );

      if (!updatedAuthor) {
        return null;
      }

      return updatedAuthor;
    },
  },
};

module.exports = resolvers;
