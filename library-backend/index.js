const mongoose = require("mongoose");
const { ApolloServer } = require("@apollo/server");
const { startStandaloneServer } = require("@apollo/server/standalone");
const jwt = require("jsonwebtoken");

const User = require("./models/user");
const typeDefs = require("./graphql/typeDefs");
const resolvers = require("./graphql/resolvers");

require("dotenv").config();

const server = new ApolloServer({
  typeDefs,
  resolvers,
});

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Database Connected!");

    const { url } = await startStandaloneServer(server, {
      listen: { port: 4000 },
      context: async ({ req }) => {
        const auth = req.headers.authorization;

        if (auth && auth.toLowerCase().startsWith("bearer ")) {
          const token = auth.substring(7);
          try {
            const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

            return {
              currentUser: await User.findById(decodedToken.id),
            };
          } catch (error) {
            return {
              currentUser: null,
            };
          }
        }
        return {
          currentUser: null,
        };
      },
    });

    console.log(`Server ready at ${url}`);
  } catch (error) {
    console.error("Server startup failed:", error);
  }
};

start();
