import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — TapPass" },
      {
        name: "description",
        content:
          "Terms of Use for the TapPass app: licence, your responsibility, stamps and rewards, campaigns, the Daily Wheel, Invite a friend, availability, and governing law.",
      },
      { property: "og:title", content: "Terms of Use — TapPass" },
      {
        property: "og:description",
        content: "Terms of Use for the TapPass app.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/terms` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/terms` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/terms` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/anvandarvillkor` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/anvandarvillkor` },
    ],
  }),
  component: TermsPageEn,
});

function TermsPageEn() {
  return (
    <LegalPage
      lang="en"
      title="Terms of Use for TapPass"
      backLabel="Back to home"
      updatedLine={<>Last updated: 22 December 2026.</>}
    >
      <LegalSection title="1. About the service">
        <p>
          TapPass is provided by Folde.AI AB, company reg. no. 559573-1372. TapPass is
          a digital stamp card where you collect stamps at connected stores by holding
          your phone against a physical NFC tag, in the app or on tappass.se without
          the app, and redeem rewards with the stamp or a code. The card on the web can
          be saved to Google Wallet or Apple Wallet. These terms apply to both the app and the web.
        </p>
      </LegalSection>

      <LegalSection title="2. Licence">
        <p>
          Your use of the app is subject to Apple's standard end-user licence agreement
          (Apple Standard EULA), available at{" "}
          <ExternalLink href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">
            https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
          </ExternalLink>
          . You are granted a personal, non-transferable right to use the app in
          accordance with these terms.
        </p>
      </LegalSection>

      <LegalSection title="3. Your responsibility">
        <p>
          You are responsible for using the app in a lawful manner and for not attempting to manipulate stamps, bonuses, rewards, redemption codes, the Daily Wheel, or invitations – for example through automated requests, multiple devices, made-up friends, reinstalling the app, or deleting cookies to get more spins or stamps.
        </p>
      </LegalSection>

      <LegalSection title="4. Stamps and rewards">
        <p>
          Stamps and rewards are provided by connected stores, and the terms for a
          specific reward are determined by the respective store. Folde.AI AB may also
          hand out stamps and bonuses (see sections 5–7). Stamps, bonuses, and
          rewards have no cash value, cannot be exchanged for money, and cannot be
          transferred.
        </p>
        <p>
          On the web, without the app, how often you can collect stamps at a place may be
          limited. Currently you can collect stamps at most once per place and day on the
          web.
        </p>
      </LegalSection>

      <LegalSection title="5. Campaigns and extra stamps">
        <p>
          Folde.AI AB may at any time hand out extra stamps and bonuses, for example in
          campaigns, through the Daily Wheel, when you invite a friend, or as compensation. We decide when, where,
          and to whom they are given. Receiving an extra stamp or bonus does not entitle
          you to more.
        </p>
      </LegalSection>

      <LegalSection title="6. The Daily Wheel – rules">
        <p>
          The Daily Wheel (Dagens hjul) is a free daily game in the app, organised and
          funded by Folde.AI AB. The following applies when the feature is available in
          your version of the app:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Participation is free. You do not need to make a purchase or have any stamps.</li>
          <li>You can spin once per day. A new spin becomes available at 00:00 Swedish time.</li>
          <li>The wheel has ten segments, four of which win. The chance of winning is therefore 40 percent per spin. The outcome is determined randomly by our server.</li>
          <li>Before spinning, you choose a city. If you win, you choose one of three randomly selected connected places in that city.</li>
          <li>The prize is a double stamp: your next stamp at the chosen place gives two stamps instead of one. The store's usual stamping rules, such as the waiting time between stamps, apply.</li>
          <li>The bonus is valid on the day you win and the following two days, until 23:59 Swedish time. After that it expires without compensation.</li>
          <li>You can have at most one active bonus per place.</li>
          <li>If the double stamp completes a card, the extra stamp carries over to the next card.</li>
          <li>Prizes have no cash value and cannot be exchanged, transferred, or redeemed for money.</li>
          <li>We may change or end the Daily Wheel. Bonuses already won then remain valid until their expiry date.</li>
          <li>Apple and Google are not sponsors of the Daily Wheel and are not involved in any way.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Invite a friend – rules">
        <p>
          Invite a friend (Bjud in en vän) is a campaign in the app, organised and funded by Folde.AI AB. The following applies when the feature is available in your version of the app:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Every user has a personal code in the app that they can share with friends.</li>
          <li>Someone who is new to TapPass can enter a friend's code within 7 days of starting to use the app on their phone. Each phone or account can enter a friend's code once. You cannot enter your own code, and two people cannot enter each other's codes.</li>
          <li>When the new user makes a real stamp – holding their phone against the stamp at a connected place – within those 7 days, both get two extra stamps at that place. If the new user has already stamped within the 7 days when the code is entered, both get the stamps right away at the first participating place.</li>
          <li>Sharing or entering a code gives no stamps in itself. Bonus stamps, for example from the Daily Wheel, do not count as a real stamp.</li>
          <li>A place may opt out of invitation stamps. The first real stamp within the 7 days at a participating place then counts.</li>
          <li>The person who invites receives stamps for at most five new users per 30 days. The new user still receives their stamps.</li>
          <li>Extra stamps have no cash value and cannot be exchanged, transferred, or redeemed for money.</li>
          <li>We may change or end Invite a friend. Stamps already given remain.</li>
          <li>Apple and Google are not sponsors of Invite a friend and are not involved in any way.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. When stamps and bonuses may be removed">
        <p>We may remove or adjust stamps and bonuses when:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>they were registered through cheating, manipulation, or other misuse,</li>
          <li>they were registered incorrectly due to a technical error,</li>
          <li>a bonus has passed its expiry date, or</li>
          <li>a store leaves TapPass. Where possible, we will notify you in the app at least 30 days before the store's card is closed.</li>
        </ul>
      </LegalSection>

      <LegalSection title="9. Availability">
        <p>
          We strive to keep the service available but cannot guarantee uninterrupted
          operation. We may update, change, or discontinue features.
        </p>
      </LegalSection>

      <LegalSection title="10. Limitation of liability">
        <p>
          The app is provided "as is" to the extent permitted by applicable law. This
          does not limit rights you have as a consumer under mandatory law.
        </p>
      </LegalSection>

      <LegalSection title="11. Governing law">
        <p>
          Swedish law applies. Disputes shall be tried by Swedish general courts,
          subject to mandatory consumer protection rules.
        </p>
      </LegalSection>

      <LegalSection title="12. Contact">
        <p>
          Folde.AI AB · <MailLink email="info@tappass.se" />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
