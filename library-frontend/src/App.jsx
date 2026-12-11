import { useState } from "react";
import { gql } from "@apollo/client";
import { useApolloClient, useQuery, useSubscription } from "@apollo/client/react";
import Authors from "./components/Authors";
import Books from "./components/Books";
import Login from "./components/Login";
import NewBook from "./components/NewBook";

const ME_QUERY = gql`
  query {
    me {
      username
      favoriteGenre
    }
  }
`;

const BOOK_ADDED_SUBSCRIPTION = gql`
  subscription {
    bookAdded {
      title
      author {
        name
      }
    }
  }
`;

const App = () => {
  const [page, setPage] = useState("authors");
  const client = useApolloClient();
  const { data, refetch } = useQuery(ME_QUERY);
  const user = data?.me;

  useSubscription(BOOK_ADDED_SUBSCRIPTION, {
    onData: async ({ data }) => {
      const book = data.data?.bookAdded;
      if (book) {
        try {
          await client.refetchQueries({
            include: ["allBooks", "allBookGenres"],
          });
        } catch (error) {
          console.error("[bookAdded] failed to refresh books:", error);
        }
        window.alert(`New book added: "${book.title}" by ${book.author.name}`);
      }
    },
  });

  return (
    <div>
      <nav>
        <button onClick={() => setPage("authors")}>authors</button>
        <button onClick={() => setPage("books")}>books</button>
        {user ? (
          <>
            <button onClick={() => setPage("add")}>add book</button>
            <button onClick={() => setPage("recommend")}>recommend</button>
            <button
              onClick={async () => {
                localStorage.removeItem("library-token");
                await client.clearStore();
                await refetch();
                setPage("authors");
              }}
            >
              logout
            </button>
          </>
        ) : (
          <button onClick={() => setPage("login")}>login</button>
        )}
      </nav>

      {user && <p>{user.username} is logged in</p>}
      {page === "login" && !user && (
        <Login
          onLogin={async (token) => {
            localStorage.setItem("library-token", token);
            await refetch();
            setPage("authors");
          }}
        />
      )}

      {page !== "login" && (
        <>
          <Authors show={page === "authors"} loggedIn={Boolean(user)} />

          <Books
            show={page === "books" || page === "recommend"}
            recommended={page === "recommend"}
            favoriteGenre={user?.favoriteGenre}
          />

          <NewBook show={page === "add" && Boolean(user)} />
        </>
      )}
    </div>
  );
};

export default App;
