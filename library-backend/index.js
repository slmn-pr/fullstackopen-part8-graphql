const mongoose = require("mongoose");
const http = require("http");
const express = require("express");
const cors = require("cors");
const { ApolloServer } = require("@apollo/server");
const {
  ApolloServerPluginDrainHttpServer,
} = require("@apollo/server/plugin/drainHttpServer");
const { expressMiddleware } = require("@as-integrations/express4");
const { WebSocketServer } = require("ws");
const { useServer } = require("graphql-ws/use/ws");
const jwt = require("jsonwebtoken");

const User = require("./models/user");
const typeDefs = require("./graphql/typeDefs");
const resolvers = require("./graphql/resolvers");

require("dotenv").config();

const app = express();
const httpServer = http.createServer(app);
const wsServer = new WebSocketServer({
  server: httpServer,
  path: "/",
});

const getContext = async (authorization) => {
  if (
    typeof authorization === "string" &&
    authorization.toLowerCase().startsWith("bearer ")
  ) {
    const token = authorization.substring(7);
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
};

let serverCleanup;

const server = new ApolloServer({
  typeDefs,
  resolvers,
  plugins: [
    ApolloServerPluginDrainHttpServer({ httpServer }),
    {
      async serverWillStart({ schema }) {
        serverCleanup = useServer(
          {
            schema,
            context: async (ctx) =>
              getContext(ctx.connectionParams?.authorization),
          },
          wsServer,
        );

        return {
          async drainServer() {
            await serverCleanup.dispose();
          },
        };
      },
    },
  ],
});

app.use(cors());

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Database Connected!");

    await server.start();
    app.use(
      "/",
      express.json(),
      expressMiddleware(server, {
        context: async ({ req }) => getContext(req.headers.authorization),
      }),
    );

    await new Promise((resolve) => {
      httpServer.listen(4000, resolve);
    });

    console.log("Server ready at http://localhost:4000");
  } catch (error) {
    console.error("Server startup failed:", error);
  }
};

start();
