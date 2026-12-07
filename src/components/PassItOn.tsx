import { useState } from "react";
import { primaryButton, secondaryButton } from "../lib/styles";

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
        // they closed the share menu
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
    <div className="space-y-3">
      <p className="break-all rounded-xl border border-mist bg-white px-4 py-3 font-semibold">
        {link}
      </p>
      <button className={primaryButton} onClick={share}>
        Pass it on
      </button>
      <button className={secondaryButton} onClick={copy}>
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

export default PassItOn;