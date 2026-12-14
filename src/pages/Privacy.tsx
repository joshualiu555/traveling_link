import { Link } from "react-router";
import { COFFEE_URL } from "../lib/config";
import { LegalPage, Section, List, Email } from "../components/LegalPage";
import * as s from "../lib/styles";

function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <Section title="The short version">
        <p>
          The Traveling Link collects only what it needs to run. There are no ads and no analytics, and
          your data is never sold.
        </p>
        <p>
          It's run by one independent developer, not a company. Questions? Email <Email />.
        </p>
      </Section>

      <Section title="What we collect">
        <List>
          <li>
            <strong>Your email address</strong>, through our sign-in provider, Clerk. We use it to sign
            you in and to send your results email. Other people never see it.
          </li>
          <li>
            <strong>Your display name</strong>, or "Anonymous" if you choose to post anonymously.
          </li>
          <li>
            <strong>Your city and country</strong>, if you choose to add them. This is optional.
          </li>
          <li>
            <strong>What you contribute</strong>: the text and photos you add to a journey.
          </li>
          <li>
            <strong>Feedback you send us</strong>, along with the page you were on and basic
            device/browser info, so we can track down bugs.
          </li>
          <li>
            <strong>Sign-in cookies</strong> from Clerk, which keep you signed in. We don't use any
            other cookies.
          </li>
        </List>
      </Section>

      <Section title="Who can see your contributions">
        <p>
          Anyone with a link to a journey can see its contributions once the journey's results are
          visible. That includes your name (unless you posted anonymously), your text, your photo,
          and your city/country if you added them.
        </p>
        <p>
          So please don't post anything you wouldn't want people with the link to see.
        </p>
      </Section>

      <Section title="Emails">
        <p>
          When a journey you're part of ends, we send you one email with a link to your results.
          That's it: no newsletters, no marketing.
        </p>
      </Section>

      <Section title="Services that handle your data">
        <p>We use a few trusted services to run the site:</p>
        <List>
          <li>
            <strong>Clerk</strong>: accounts and sign-in. If you sign in with Google, Google is
            involved too.
          </li>
          <li>
            <strong>Neon</strong>: our database.
          </li>
          <li>
            <strong>Vercel</strong>: hosting and photo storage.
          </li>
          <li>
            <strong>Resend</strong>: sends the results email.
          </li>
          <li>
            <strong>OpenAI</strong>: the text and photos you contribute are checked by OpenAI's
            moderation service to block harmful content.
          </li>
        </List>
        <p>
          The "Buy me a coffee" button links to{" "}
          <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer" className={s.link}>
            Buy Me a Coffee
          </a>
          , an outside site. Any payment happens there, under their privacy policy. We never see
          your payment details.
        </p>
      </Section>

      <Section title="Removing your data">
        <List>
          <li>
            You can remove your own contribution at any time with "Remove mine". This erases its text
            and photo.
          </li>
          <li>
            Ended journeys where nobody but the creator contributed are deleted automatically 3 days
            after they end.
          </li>
          <li>
            Deleting your account does <strong>not</strong> remove your contributions automatically.
            Remove them first, or email <Email /> and we'll remove them for you.
          </li>
        </List>
      </Section>

      <Section title="Kids">
        <p>
          You must be 13 or older to use The Traveling Link. If we learn that someone under 13 has an
          account, we'll delete their content.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If this policy changes, we'll update it here and change the date at the top.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions or requests about your data: <Email />. See also our{" "}
          <Link to="/terms" className={s.link}>Terms of Service</Link>.
        </p>
      </Section>
    </LegalPage>
  );
}

export default Privacy;
