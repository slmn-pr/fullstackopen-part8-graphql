import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";

const LOGIN_MUTATION = gql`
  mutation login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      value
    }
  }
`;

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [requestError, setRequestError] = useState("");
  const [login, { loading, error }] = useMutation(LOGIN_MUTATION);

  const submit = async (event) => {
    event.preventDefault();

    try {
      const result = await login({ variables: { username, password } });
      await onLogin(result.data.login.value);
    } catch (loginError) {
      setRequestError(loginError.message);
    }
  };

  return (
    <form onSubmit={submit}>
      <div>
        <label htmlFor="username">username</label>
        <input
          id="username"
          value={username}
          onChange={({ target }) => setUsername(target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="password">password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={({ target }) => setPassword(target.value)}
          required
        />
      </div>
      <button type="submit" disabled={loading}>
        {loading ? "logging in..." : "login"}
      </button>
      {(error || requestError) && (
        <p>Login failed: {requestError || error.message}</p>
      )}
    </form>
  );
};

export default Login;
