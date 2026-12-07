import { Link } from "react-router";

type Props = {
  message: string;
  big?: boolean;
};

function StartYourOwn({ message, big = false }: Props) {
  if (big) {
    return (
      <section>
        <h2>Your turn to start one 🌍</h2>
        <p>{message}</p>
        <Link to="/">Start your own journey</Link>
      </section>
    );
  }

  return (
    <p>
      {message} <Link to="/">Start your own journey →</Link>
    </p>
  );
}

export default StartYourOwn;