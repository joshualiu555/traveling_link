import { Link } from "react-router";
import { COFFEE_URL } from "../lib/config";
import { LegalPage, Section, List, Email } from "../components/LegalPage";
import * as s from "../lib/styles";

function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <Section title="Welcome">
        <p>
          The Traveling Link lets you start a journey with a prompt and pass a link from person to
          person to see where it travels. It's run by one independent developer, not a company.
          ("We" and "us" here means that developer.)
        </p>
        <p>
          By using the site, you agree to these terms and our{" "}
          <Link to="/privacy" className={s.link}>Privacy Policy</Link>. If you don't agree, please
          don't use it.
        </p>
      </Section>

      <Section title="You must be 13 or older">
        <p>
          You need to be at least 13 to use The Traveling Link. If we learn that someone under 13 has
          an account, we'll delete their content.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          You own what you post. By posting it, you give us permission to store it and show it in the
          app, to anyone with a link to the journey, so the site can work.
        </p>
        <p>
          Only post things you have the right to share. You can remove your own contribution at any
          time with "Remove mine".
        </p>
      </Section>

      <Section title="What's not allowed">
        <p>Please keep it kind. Don't post:</p>
        <List>
          <li>Anything illegal</li>
          <li>Hateful, harassing, or threatening content</li>
          <li>Sexual content</li>
          <li>Violent or graphic content</li>
          <li>Spam</li>
          <li>
            Any sexual content involving minors. We report child sexual abuse material to the National
            Center for Missing &amp; Exploited Children (NCMEC).
          </li>
        </List>
      </Section>

      <Section title="Moderation">
        <p>
          Text and photos are checked automatically before they're posted, and anyone can report a
          contribution. Contributions that get enough reports are hidden automatically until we
          review them.
        </p>
        <p>
          We can hide or remove any content, and ban accounts, if we believe they break these terms.
        </p>
      </Section>

      <Section title="Copyright">
        <p>
          If you think something on the site infringes your copyright, email <Email /> with a link to
          it and an explanation, and we'll look into it.
        </p>
      </Section>

      <Section title="Donations">
        <p>
          You can support the site through{" "}
          <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer" className={s.link}>
            Buy Me a Coffee
          </a>
          . Donations are completely voluntary and don't unlock any features. Payments are handled by
          Buy Me a Coffee, not by us.
        </p>
      </Section>

      <Section title="No guarantees">
        <p>
          The Traveling Link is provided "as is", without any guarantees. It might have bugs or
          downtime, and content could be lost. We may change or stop the service at any time.
        </p>
        <p>
          To the extent the law allows, we're not responsible for any loss or damage from using the
          site, or for what other people post.
        </p>
      </Section>

      <Section title="Changes to these terms">
        <p>
          If these terms change, we'll update them here and change the date at the top. Using the site
          after that means you accept the new terms.
        </p>
      </Section>

      <Section title="Governing law">
        <p>These terms are governed by the laws of the State of Tennessee, USA.</p>
      </Section>

      <Section title="Contact">
        <p>
          Questions? Email <Email />.
        </p>
      </Section>
    </LegalPage>
  );
}

export default Terms;
