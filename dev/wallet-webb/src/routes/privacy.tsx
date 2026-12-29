import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — TapPass" },
      {
        name: "description",
        content:
          "TapPass privacy policy. What data we process, purposes, recipients, storage, and your rights under GDPR.",
      },
      { property: "og:title", content: "Privacy Policy — TapPass" },
      {
        property: "og:description",
        content: "What data we process and your rights under GDPR.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/privacy` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/privacy` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/privacy` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/integritet` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/integritet` },
    ],
  }),
  component: PrivacyPageEn,
});

function PrivacyPageEn() {
  return (
    <LegalPage
      lang="en"
      title="Privacy Policy for TapPass"
      backLabel="Back to home"
      updatedLine={<>Last updated: 29 December 2026.</>}
    >
      <p>
        This privacy policy describes how Folde.AI AB ("we", "us") processes personal
        data in the TapPass mobile app ("the app") and in the stamp card on tappass.se. We value your privacy and process
        data in accordance with the EU General Data Protection Regulation (GDPR).
      </p>

      <LegalSection title="1. Data controller">
        <p>
          Folde.AI AB, company reg. no. 559573-1372, Regnbågsvägen 5B, 141 32 Huddinge,
          Sweden. Contact for data protection matters:{" "}
          <MailLink email="info@tappass.se" />.
        </p>
      </LegalSection>

      <LegalSection title="2. What data we process">
        <p>TapPass is built to require as little information as possible. We process:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            An anonymous, randomly generated device ID created by the app and stored
            locally on your device. It is used solely to make the app work and is not
            linked to your name, your email, or your real identity.
          </li>
          <li>
            Stamp and reward data linked to the device ID – i.e. how many stamps you
            have collected at connected stores and which rewards have been redeemed.
            This data is stored in our database (at our supplier Supabase) so that your
            cards persist and work.
          </li>
          <li>
            The Daily Wheel: when you spin, we store the result and any bonus (which
            place and when it expires), linked to the device ID, so that you can spin
            once per day and receive the bonus at your next stamp. The city you choose
            is stored only on your phone. It is sent along when you spin, to select
            places, but is not stored by us.
          </li>
          <li>
            Invite a friend: your personal code and, if you have entered a friend's code, who invited you, when you first stamped and at which place the stamps were given – linked to the device IDs. The person who invited you learns that you have stamped and at which place, but not who you are. You share the code yourself; we never get access to your contacts.
          </li>
          <li>
            The stamp card on the web: if you collect stamps on tappass.se without the app,
            we store a random web ID in a cookie (tp_web) in your browser, for up to 400 days
            after you last used it. It works like the device ID and is used only to
            recognise your card.
          </li>
          <li>
            Google Wallet: only if you choose to save the card there, we send the card's
            content to Google – the place's name and colour, your stamps and rewards, any
            code, and a link to the card. No name, email address or phone number. Google
            processes this data under its own privacy policy.
          </li>
          <li>
            Apple Wallet: only if you choose to save the card there, your iPhone downloads the
            card from us. We then store the identifier and notification address that Wallet
            sends, so that the card can be updated. When the card changes we send an empty
            notification via Apple, without stamps or rewards. If you remove the card from
            Wallet, we delete this data.
          </li>
          <li>
            Move to the app: if you move your stamps from the web to the app, we link the
            browser's ID and your Wallet cards to the app's ID, so that they all show the same stamps.
          </li>
          <li>
            Open the card: when you open the link on your Wallet card, we link the browser's ID to
            that card. If the browser has stamps of its own, we first ask whether to combine the cards.
          </li>
        </ul>
        <p>
          We do not collect your name, email address, location information, or purchase
          history and link it to your identity.
        </p>
      </LegalSection>

      <LegalSection title="3. Purpose and legal basis">
        <p>
          We process data solely to deliver the loyalty service — registering stamps,
          redeeming rewards and, if you use them, the Daily Wheel, Invite a friend, the stamp card on the web, Google Wallet and Apple Wallet. The legal basis is performance of a contract and our
          legitimate interest in delivering a working service (Article 6(1)(b) and (f)
          GDPR).
        </p>
      </LegalSection>

      <LegalSection title="4. Ads">
        <p>
          The app is free and may over time display ads from external ad networks. When
          ads are activated, such networks may process limited data (e.g. device ID) to
          display ads. We will then update this policy with information about the ad
          providers involved and, where applicable, ask for your consent where the law
          requires it. At present, no tracking of you for advertising purposes across
          other apps or websites takes place.
        </p>
      </LegalSection>

      <LegalSection title="5. Recipients and sub-processors">
        <p>
          To operate the service we engage trusted suppliers who process data on our
          behalf:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Supabase (database and backend services)</li>
          <li>Expo (app infrastructure and distribution)</li>
          <li>Google Fonts (font display)</li>
          <li>Lovable (hosting of tappass.se, including the stamp card on the web)</li>
          <li>Google (Google Wallet – only if you save the card there)</li>
          <li>Apple (notifications to Apple Wallet – only if you save the card there)</li>
        </ul>
        <p>
          Any in-app purchases are handled by Apple. We do not share your data for
          these parties' own marketing purposes.
        </p>
      </LegalSection>

      <LegalSection title="6. Storage and deletion">
        <p>
          We keep data for as long as needed to provide the service. You can request
          deletion at any time via <MailLink email="info@tappass.se" />.
        </p>
        <p>
          You can delete the cookie on the web yourself in your browser settings, and a
          card in Google Wallet or Apple Wallet is removed there. If you also want us to delete
          the stamps linked to the card, contact us.
        </p>
      </LegalSection>

      <LegalSection title="7. Transfers outside the EU/EEA">
        <p>
          If any supplier processes data outside the EU/EEA, this is done with
          appropriate safeguards under GDPR, e.g. the European Commission's Standard
          Contractual Clauses.
        </p>
        <p>
          If you save the card in Google Wallet, its content is shared with Google (see
          section 2), which may process it outside the EU/EEA. If you save it in Apple
          Wallet, notifications that the card has changed go via Apple, which may process
          the notification address outside the EU/EEA.
        </p>
      </LegalSection>

      <LegalSection title="8. Your rights">
        <p>
          You have the right of access, rectification, erasure, restriction, objection,
          and data portability under GDPR. Contact us at{" "}
          <MailLink email="info@tappass.se" />. You also have the right to lodge a
          complaint with the Swedish Authority for Privacy Protection (IMY).
        </p>
      </LegalSection>

      <LegalSection title="9. Changes">
        <p>
          We may update this policy. Material changes are announced in the app or on
          tappass.se.
        </p>
      </LegalSection>

      <LegalSection title="10. Contact">
        <p>
          Folde.AI AB · <MailLink email="info@tappass.se" /> · Regnbågsvägen 5B,
          141 32 Huddinge, Sweden.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
