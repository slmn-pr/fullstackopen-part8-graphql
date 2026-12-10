import { gql } from "@apollo/client";
import { useState } from "react";
import { useMutation } from "@apollo/client/react";

const ADD_BOOK_MUTATION = gql`
  mutation add_book(
    $title: String!
    $author: String!
    $published: Int!
    $genres: [String!]!
  ) {
    addBook(
      title: $title
      author: $author
      published: $published
      genres: $genres
    ) {
      title
      author {
        name
      }
      published
      genres
      id
    }
  }
`;

const BOOK_QUERY = gql`
  query allBooks {
    allBooks {
      title
      author {
        name
      }
      published
      genres
      id
    }
  }
`;

const AUTHOR_QUERY = gql`
  query allAuthors {
    allAuthors {
      name
      born
      bookCount
    }
  }
`;

const NewBook = (props) => {
  const [addBook, { loading, error }] = useMutation(ADD_BOOK_MUTATION);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [published, setPublished] = useState("");
  const [genre, setGenre] = useState("");
  const [genres, setGenres] = useState([]);

  if (!props.show) {
    return null;
  }

  const submit = async (event) => {
    event.preventDefault();

    try {
      await addBook({
        variables: { title, author, published: Number(published), genres },
        refetchQueries: [{ query: BOOK_QUERY }, { query: AUTHOR_QUERY }],
        awaitRefetchQueries: true,
      });
      setTitle("");
      setPublished("");
      setAuthor("");
      setGenres([]);
      setGenre("");
    } catch (error) {
      console.error("[NewBook] submit, error: ", error);
    }
  };

  const addGenre = () => {
    const trimmedGenre = genre.trim();

    if (trimmedGenre && !genres.includes(trimmedGenre)) {
      setGenres(genres.concat(trimmedGenre));
    }

    setGenre("");
  };

  return (
    <div>
      <form onSubmit={submit}>
        <div>
          <label htmlFor="title">title</label>
          <input
            id="title"
            value={title}
            onChange={({ target }) => setTitle(target.value)}
          />
        </div>
        <div>
          <label htmlFor="author">author</label>
          <input
            id="author"
            value={author}
            onChange={({ target }) => setAuthor(target.value)}
          />
        </div>
        <div>
          <label htmlFor="published">published</label>
          <input
            id="published"
            type="number"
            value={published}
            onChange={({ target }) => setPublished(target.value)}
          />
        </div>
        <div>
          <label htmlFor="genre">genre</label>
          <input
            id="genre"
            value={genre}
            onChange={({ target }) => setGenre(target.value)}
          />
          <button onClick={addGenre} type="button">
            add genre
          </button>
        </div>
        <div>genres: {genres.join(" ")}</div>
        <button type="submit" disabled={loading}>
          {loading ? "creating..." : "create book"}
        </button>

        {error && <p>Error: {error.message}</p>}
      </form>
    </div>
  );
};

export default NewBook;
