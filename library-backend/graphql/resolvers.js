const { GraphQLError } = require("graphql");

const Book = require("../models/book");
const Author = require("../models/author");

const resolvers = {
  Query: {
    bookCount: async () => await Book.countDocuments({}),
    authorCount: async () => await Author.countDocuments({}),

    allBooks: async (root, args) => {
      const filter = {};

      if (args.author) {
        const author = await Author.findOne({ name: args.author });

        if (!author) return [];

        filter.author = author._id;
      }

      if (args.genre) filter.genres = args.genre;

      return await Book.find(filter).populate("author");
    },
    allAuthors: async () => await Author.find({}),
  },

  Mutation: {
    addBook: async (root, args) => {
      try {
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
      } catch (error) {
        console.error("[addBook] error:", error);

        if (error.name === "ValidationError") {
          throw new GraphQLError(error.message, {
            extensions: {
              code: "BAD_USER_INPUT",
            },
          });
        }

        throw error;
      }
    },
    editAuthor: async (root, args) => {
      try {
        const updatedAuthor = await Author.findOneAndUpdate(
          { name: args.name },
          {
            born: args.setBornTo,
          },
          { returnDocument: "after", runValidators: true },
        );

        if (!updatedAuthor) {
          return null;
        }

        return updatedAuthor;
      } catch (error) {
        if (error.name === "ValidationError") {
          throw new GraphQLError(error.message, {
            extensions: {
              code: "BAD_USER_INPUT",
            },
          });
        }

        throw error;
      }
    },
  },
};

module.exports = resolvers;
