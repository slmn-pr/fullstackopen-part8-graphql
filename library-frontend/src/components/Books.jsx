import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";

const BOOKS_QUERY = gql`
  query {
    allBooks {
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

const Books = (props) => {
  const { data, loading, error } = useQuery(BOOKS_QUERY);
  const [selectedGenre, setSelectedGenre] = useState("");

  if (!props.show) {
    return null;
  }

  if (loading) {
    return <div>Loading books</div>;
  }

  if (error) {
    return <div>Failed to fetch books</div>;
  }

  const books = data.allBooks;
  const genres = [...new Set(books.flatMap((book) => book.genres))].sort();
  const visibleBooks = books.filter(
    (book) =>
      (props.recommended ||
        !selectedGenre ||
        book.genres.includes(selectedGenre)) &&
      (!props.recommended || book.genres.includes(props.favoriteGenre)),
  );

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
          {visibleBooks.map((book) => (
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
