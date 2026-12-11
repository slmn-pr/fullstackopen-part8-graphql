const { after, before, test } = require('node:test')
const assert = require('node:assert')
const { ApolloServer } = require('../library-backend/node_modules/@apollo/server')
const { parse, subscribe } = require('../library-backend/node_modules/graphql')
const typeDefs = require('../library-backend/graphql/typeDefs')
const resolvers = require('../library-backend/graphql/resolvers')
const {
  setupDatabase,
  teardownDatabase,
  seedDatabase,
  createTestUser,
} = require('./test_helper')

const ADD_BOOK = `
  mutation ($title: String!, $author: String!, $published: Int!, $genres: [String!]!) {
    addBook(title: $title, author: $author, published: $published, genres: $genres) {
      title
      published
      author { name }
      genres
      id
    }
  }
`

const BOOK_ADDED = `
  subscription {
    bookAdded {
      title
      published
      author { name }
      genres
      id
    }
  }
`

let server
let schema
let testUser

before(async () => {
  await setupDatabase()
  await seedDatabase()
  testUser = await createTestUser('subscriptionuser', 'refactoring')

  server = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [
      {
        async serverWillStart({ schema: executableSchema }) {
          schema = executableSchema
        },
      },
    ],
  })
  await server.start()
})

after(async () => {
  if (server) {
    await server.stop()
  }
  await teardownDatabase()
})

test('publishes the new book details to every bookAdded subscriber', async () => {
  const subscribers = await Promise.all([
    subscribe({ schema, document: parse(BOOK_ADDED) }),
    subscribe({ schema, document: parse(BOOK_ADDED) }),
  ])
  for (const subscriber of subscribers) {
    assert.strictEqual(typeof subscriber[Symbol.asyncIterator], 'function')
  }

  try {
    const pendingEvents = subscribers.map((subscriber) => subscriber.next())
    const response = await server.executeOperation(
      {
        query: ADD_BOOK,
        variables: {
          title: 'Subscription Test Book',
          author: 'Subscription Test Author',
          published: 2026,
          genres: ['testing', 'subscriptions'],
        },
      },
      { contextValue: { currentUser: testUser } },
    )

    const result = response.body.singleResult
    assert.strictEqual(result.errors, undefined)
    assert.strictEqual(result.data.addBook.title, 'Subscription Test Book')

    const events = await Promise.all(pendingEvents)
    for (const event of events) {
      assert.strictEqual(event.done, false)
      assert.deepStrictEqual(event.value.data.bookAdded, result.data.addBook)
    }
  } finally {
    await Promise.all(subscribers.map((subscriber) => subscriber.return()))
  }
})
