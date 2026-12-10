import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";

const BOOKS_QUERY = gql`
  query allBooks($genre: String) {
    allBooks(genre: $genre) {
      title
      published
      author {
        name
      }
      genres
      id
    }
  }
`;

const GENRES_QUERY = gql`
  query allBookGenres {
    allBooks {
      genres
    }
  }
`;

const Books = (props) => {
  const [selectedGenre, setSelectedGenre] = useState("");
  const genre = props.recommended ? props.favoriteGenre : selectedGenre;
  const { data, loading, error } = useQuery(BOOKS_QUERY, {
    variables: { genre: genre || undefined },
  });
  const {
    data: genreData,
    loading: genresLoading,
    error: genresError,
  } = useQuery(GENRES_QUERY);

  if (!props.show) {
    return null;
  }

  if (loading || genresLoading) {
    return <div>Loading books</div>;
  }

  if (error || genresError) {
    return <div>Failed to fetch books: {(error || genresError).message}</div>;
  }

  const books = data.allBooks;
  const genres = [
    ...new Set(genreData.allBooks.flatMap((book) => book.genres)),
  ].sort();

  return (
    <div>
      <h2>{props.recommended ? "recommendations" : "books"}</h2>
      {props.recommended ? (
        <p>books in your favorite genre: {props.favoriteGenre}</p>
      ) : (
        <div>
          <button onClick={() => setSelectedGenre("")}>all genres</button>
          {genres.map((genre) => (
            <button key={genre} onClick={() => setSelectedGenre(genre)}>
              {genre}
            </button>
          ))}
          {selectedGenre && <p>in genre {selectedGenre}</p>}
        </div>
      )}

      <table>
        <tbody>
          <tr>
            <th></th>
            <th>author</th>
            <th>published</th>
            <th>genres</th>
          </tr>
          {books.map((book) => (
            <tr key={book.id}>
              <td>{book.title}</td>
              <td>{book.author.name}</td>
              <td>{book.published}</td>
              <td>{book.genres.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Books;
