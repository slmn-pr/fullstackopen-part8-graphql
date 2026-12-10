import { gql } from "@apollo/client";
import { useQuery, useMutation } from "@apollo/client/react";
import { useState } from "react";

const AUTHORS_QUERY = gql`
  query allAuthors {
    allAuthors {
      name
      born
      bookCount
    }
  }
`;

const EDIT_AUTHOR_MUTATION = gql`
  mutation editAuthor($name: String!, $setBornTo: Int!) {
    editAuthor(name: $name, setBornTo: $setBornTo) {
      name
      born
      bookCount
    }
  }
`;

const Authors = (props) => {
  const { data, loading, error } = useQuery(AUTHORS_QUERY);

  const [editAuthor, { loading: updating, error: updateError }] = useMutation(
    EDIT_AUTHOR_MUTATION,
    {
      refetchQueries: [{ query: AUTHORS_QUERY }],
      awaitRefetchQueries: true,
    },
  );

  const [selectedAuthor, setSelectedAuthor] = useState("");
  const [born, setBorn] = useState("");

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

  const submit = async (event) => {
    event.preventDefault();

    try {
      await editAuthor({
        variables: {
          name: selectedAuthor,
          setBornTo: Number(born),
        },
      });

      setBorn("");
    } catch (error) {
      console.error("Failed to update author:", error);
    }
  };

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
              <td>{a.born || "unknown"}</td>
              <td>{a.bookCount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {props.loggedIn && (
        <>
          <h2>Set birthyear</h2>

          <form onSubmit={submit}>
            <div>
              <label htmlFor="author">author</label>
              <select
                id="author"
                name="name"
                value={selectedAuthor}
                onChange={({ target }) => setSelectedAuthor(target.value)}
                required
              >
                <option value="" disabled>
                  select author
                </option>

                {authors.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="born">born</label>
              <input
                id="born"
                type="number"
                value={born}
                onChange={({ target }) => setBorn(target.value)}
                required
              />
            </div>

            <button type="submit" disabled={updating}>
              {updating ? "updating..." : "update author"}
            </button>

            {updateError && <p>Error: {updateError.message}</p>}
          </form>
        </>
      )}
    </div>
  );
};

export default Authors;
