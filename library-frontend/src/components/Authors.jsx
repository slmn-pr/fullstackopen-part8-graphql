import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";

const AUTHORS_QUERY = gql`
  query {
    allAuthors {
      name
      born
      bookCount
    }
  }
`;

const Authors = (props) => {
  const { data, loading, error } = useQuery(AUTHORS_QUERY);

  if (!props.show) {
    return null;
  }

  if (loading) {
    return <p>Loading authors...</p>;
  }

  if (error) {
    return <p>Error loading authors: {error.message}</p>;
  }

  const authors = data.allAuthors;

  return (
    <div>
      <h2>authors</h2>
      <table>
        <tbody>
          <tr>
            <th></th>
            <th>born</th>
            <th>books</th>
          </tr>
          {authors.map((a) => (
            <tr key={a.name}>
              <td>{a.name}</td>
              <td>{a.born}</td>
              <td>{a.bookCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Authors;
