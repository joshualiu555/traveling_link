import { Link } from "react-router";
import * as s from "../lib/styles";

type Props = {
  message: string;
  big?: boolean;
};

function StartYourOwn({ message, big = false }: Props) {
  if (big) {
    return (
      <section className="mt-12 rounded-2xl bg-ink px-6 py-7 text-white">
        <h2 className="text-2xl font-extrabold">Your turn to start one</h2>
        <p className="mt-2 text-white/80">{message}</p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-full bg-stop px-6 py-3 font-extrabold text-ink hover:bg-white"
        >
          Start your own journey
        </Link>
      </section>
    );
  }

  return (
    <p className={`mt-8 ${s.note}`}>
      {message}{" "}
      <Link to="/" className={s.link}>
        Start your own journey
      </Link>
    </p>
  );
}

export default StartYourOwn;