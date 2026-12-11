const { GraphQLError } = require("graphql");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Book = require("../models/book");
const Author = require("../models/author");
const User = require("../models/user");
const pubsub = require("../utils/pubsub");

const TEMP_PASSWORD = "12345678";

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
    allAuthors: async () => {
      const authors = await Author.find({});

      if (authors.length === 0) return [];

      const authorIds = authors.map((author) => author._id);
      const counts = await Book.aggregate([
        { $match: { author: { $in: authorIds } } },
        { $group: { _id: "$author", count: { $sum: 1 } } },
      ]);

      const countsByAuthor = new Map(
        counts.map((item) => [item._id.toString(), item.count]),
      );

      return authors.map((author) => ({
        id: author._id,
        name: author.name,
        born: author.born,
        bookCount: countsByAuthor.get(author._id.toString()) ?? 0,
      }));
    },
    me: (root, args, context) => {
      return context.currentUser;
    },
  },

  Mutation: {
    addBook: async (root, args, context) => {
      if (!context.currentUser) {
        throw new GraphQLError("Not authenticated", {
          extensions: {
            code: "UNAUTHENTICATED",
          },
        });
      }

      try {
        const existingBook = await Book.findOne({ title: args.title });
        if (existingBook) {
          throw new GraphQLError("Book title must be unique", {
            extensions: {
              code: "BAD_USER_INPUT",
            },
          });
        }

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
        const populatedBook = await savedBook.populate("author");

        await pubsub.publish("BOOK_ADDED", {
          bookAdded: populatedBook,
        });

        return populatedBook;
      } catch (error) {
        console.error("[addBook] error:", error);

        if (error.name === "ValidationError" || error.code === 11000) {
          throw new GraphQLError(error.message, {
            extensions: {
              code: "BAD_USER_INPUT",
            },
          });
        }

        throw error;
      }
    },
    editAuthor: async (root, args, context) => {
      if (!context.currentUser) {
        throw new GraphQLError("Not authenticated", {
          extensions: {
            code: "UNAUTHENTICATED",
          },
        });
      }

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

    createUser: async (root, args) => {
      const { username, favoriteGenre } = args;

      try {
        const passwordHash = await bcrypt.hash(TEMP_PASSWORD, 10);

        const newUser = new User({
          username,
          favoriteGenre,
          passwordHash,
        });

        return await newUser.save();
      } catch (error) {
        if (error.name === "ValidationError" || error.code === 11000) {
          throw new GraphQLError(error.message, {
            extensions: {
              code: "BAD_USER_INPUT",
            },
          });
        }

        throw error;
      }
    },

    login: async (root, args) => {
      const { username, password } = args;

      const existUser = await User.findOne({ username });

      if (!existUser)
        throw new GraphQLError("Username or password is wrong", {
          extensions: {
            code: "AUTHENTICATION_FAILED",
          },
        });

      const isMatchPassword = await bcrypt.compare(
        password,
        existUser.passwordHash,
      );
      if (!isMatchPassword)
        throw new GraphQLError("Username or password is wrong", {
          extensions: {
            code: "AUTHENTICATION_FAILED",
          },
        });

      const token = jwt.sign(
        {
          id: existUser._id,
          username: existUser.username,
          favoriteGenre: existUser.favoriteGenre,
        },
        process.env.JWT_SECRET,
      );

      return { value: token };
    },

    _resetDatabase: async () => {
      if (process.env.NODE_ENV !== "test") {
        throw new GraphQLError("_resetDatabase is only available in test mode");
      }
      await Author.deleteMany({});
      await Book.deleteMany({});
      await User.deleteMany({});
      return true;
    },
  },

  Subscription: {
    bookAdded: {
      subscribe: () => pubsub.asyncIterableIterator("BOOK_ADDED"),
    },
  },

  Author: {
    bookCount: async (author) => {
      if (Number.isInteger(author.bookCount)) return author.bookCount;

      return await Book.countDocuments({ author: author._id });
    },
  },
};

module.exports = resolvers;
