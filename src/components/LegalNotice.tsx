import { Link } from "react-router";
import * as s from "../lib/styles";

// Shown under the buttons that create or add to a journey
function LegalNotice() {
  return (
    <p className="mt-3 text-xs text-ink/60">
      By continuing you agree to the{" "}
      <Link to="/terms" className={s.link}>Terms</Link> and{" "}
      <Link to="/privacy" className={s.link}>Privacy Policy</Link> and confirm you're 13 or older.
    </p>
  );
}

export default LegalNotice;
