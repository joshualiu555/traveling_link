import { useState } from "react";

type Props = {
  link: string;
  prompt: string;
};

function PassItOn({ link, prompt }: Props) {
  const [copied, setCopied] = useState(false);
  const message = `You've been passed a Traveling Link 🌍 "${prompt}" Add yours and pass it on:`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text: message, url: link });
      } catch {
        // they closed the share menu — do nothing
      }
    } else {
      window.location.href = `sms:?&body=${encodeURIComponent(message + " " + link)}`;
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <div>
      <p>{link}</p>
      <button onClick={share}>Pass it on</button>
      <button onClick={copy}>{copied ? "Copied!" : "Copy link"}</button>
    </div>
  );
}

export default PassItOn;