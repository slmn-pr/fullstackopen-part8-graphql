import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

const BOOKS_QUERY = gql`
  query {
    allBooks {
      title
      published
      author
      id
    }
  }
`;

const Books = (props) => {
  const { data, loading, error } = useQuery(BOOKS_QUERY);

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

  return (
    <div>
      <h2>books</h2>

      <table>
        <tbody>
          <tr>
            <th></th>
            <th>author</th>
            <th>published</th>
          </tr>
          {books.map((a) => (
            <tr key={a.id}>
              <td>{a.title}</td>
              <td>{a.author}</td>
              <td>{a.published}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Books;
