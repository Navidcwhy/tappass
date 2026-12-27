import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/purchase-terms")({
  head: () => ({
    meta: [
      { title: "Purchase Terms — TapPass" },
      {
        name: "description",
        content:
          "Purchase and payment terms for TapPass. The app is free today; future in-app purchases run via Apple. TapPass for stores is sold against invoice.",
      },
      { property: "og:title", content: "Purchase and Payment Terms — TapPass" },
      {
        property: "og:description",
        content:
          "The app is free today; future in-app purchases run via Apple. TapPass for stores is sold against invoice.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/purchase-terms` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/purchase-terms` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/purchase-terms` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/kopvillkor` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/kopvillkor` },
    ],
  }),
  component: PurchaseTermsEn,
});

function PurchaseTermsEn() {
  return (
    <LegalPage
      lang="en"
      title="Purchase and Payment Terms for TapPass"
      backLabel="Back to home"
      updatedLine={<>Last updated: 27 December 2026.</>}
    >
      <LegalSection title="1. General">
        <p>
          TapPass is provided by Folde.AI AB, company reg. no. 559573-1372,
          Regnbågsvägen 5B, 141 32 Huddinge, Sweden. Email:{" "}
          <MailLink email="info@tappass.se" />. (Folde.AI AB has identified itself as
          a trader under the EU Digital Services Act.)
        </p>
      </LegalSection>

      <LegalSection title="2. The app is free today">
        <p>
          The TapPass app is free to download and use. At present, the app contains
          no in-app purchases.
        </p>
      </LegalSection>

      <LegalSection title="3. Future in-app purchases">
        <p>
          Certain features or content may in the future be offered as in-app
          purchases. If so, prices will be shown in the app before purchase and will
          include applicable VAT. Such purchases are processed and billed via the
          Apple App Store in accordance with Apple's terms; we do not store your
          payment or card details — these are handled by Apple. For digital content
          delivered immediately, the right of withdrawal may cease once delivery has
          begun with your consent, in accordance with Swedish and EU consumer
          legislation. Refunds are handled according to Apple's procedures via{" "}
          <ExternalLink href="https://support.apple.com/">
            https://support.apple.com/
          </ExternalLink>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. Purchase of TapPass for stores">
        <p>
          TapPass for stores and cafés is sold by Folde.AI AB outside the app, to
          businesses, against invoice. All prices are stated including VAT. The
          monthly price is SEK 459 incl. VAT per location. For chains (from 2
          locations under the same name or group) the price is SEK 399, 359 and 319
          per month incl. VAT per location for 2–4, 5–9 and 10 or more locations
          respectively.
        </p>
        <p>
          The start fee is SEK 200 incl. VAT (one-off) per location; for chains, one
          start fee is charged for the whole chain. The start fee covers
          administration, setting up the merchant panel, a kick-off meeting of about
          15 minutes and Folde.AI AB providing one NFC stamp with the TapPass logo
          per location, delivered to the address given when ordering. The start fee
          is not a purchase of the stamp.
        </p>
        <p>
          The first 30 days are a free trial. After the trial the first invoice is
          sent, and the start fee is charged on it. There is no commitment period.
          Payment is made against invoice according to the stated payment terms.
        </p>
        <p>
          <strong>Offer until 31 January 2027.</strong> Merchants that order TapPass
          no later than 31 January 2027 get their first two months free of charge,
          instead of the 30-day trial. The first invoice, which includes the start
          fee, is sent when the two months have ended.
        </p>
        <p>
          <strong>The stamp.</strong> The stamp is owned by Folde.AI AB. The merchant
          may use the stamp for as long as the agreement is in force but does not buy
          it. The merchant may not transfer, rent out, alter or reprogram the stamp.
        </p>
        <p>
          The merchant is responsible for the stamp while it is in the merchant's
          possession. If the stamp is lost or broken for reasons other than normal
          wear or a manufacturing defect, SEK 249 incl. VAT is charged for a
          replacement stamp.
        </p>
        <p>
          When the agreement ends, Folde.AI AB deactivates the stamp in the service.
          The merchant shall return the stamp within 30 days following Folde.AI AB's
          instructions, and Folde.AI AB has the right to collect it. If the stamp is
          not returned, SEK 249 incl. VAT is charged.
        </p>
      </LegalSection>

      <LegalSection title="5. Campaign and bonus stamps at connected stores">
        <p>
          By connecting to TapPass, the store accepts that Folde.AI AB may at any time, and to the extent Folde.AI AB decides, hand out campaign and bonus stamps that are valid at the store – for example double stamps through the Daily Wheel, two extra stamps each to a new customer and the person who invited them when the new customer stamps for the first time (Invite a friend), other campaigns, or compensation to customers.
        </p>
        <p>
          The store shall accept such stamps in the same way as ordinary stamps and
          bears the cost of the rewards customers receive, without compensation from
          Folde.AI AB.
        </p>
        <p>
          Folde.AI AB may also remove or adjust stamps and bonuses, for example in the
          event of cheating, technical errors, or when a bonus has expired.
        </p>
        <p>
          The store can ask Folde.AI AB to turn off the Daily Wheel or invitation stamps at the store. Stamps and bonuses already handed out then remain valid.
        </p>
        <p>Campaign and bonus stamps are reported to the store in the merchant panel.</p>
      </LegalSection>

      <LegalSection title="6. Complaints and support">
        <p>
          Defects or shortcomings in the service, digital content, or delivered
          materials should be reported to <MailLink email="info@tappass.se" />.
          Consumers have the right to complain about defects under mandatory
          consumer protection legislation; for business customers, the terms agreed
          apply.
        </p>
      </LegalSection>

      <LegalSection title="7. Dispute resolution for consumers">
        <p>
          In the event of a dispute, consumers can turn to the Swedish National
          Board for Consumer Disputes (Allmänna reklamationsnämnden, ARN), Box 174,
          101 23 Stockholm,{" "}
          <ExternalLink href="https://www.arn.se">www.arn.se</ExternalLink>.
        </p>
      </LegalSection>

      <LegalSection title="8. Governing law">
        <p>
          Swedish law applies. Disputes shall be tried by Swedish general courts,
          subject to mandatory consumer protection rules.
        </p>
      </LegalSection>

      <LegalSection title="9. Contact">
        <p>
          Folde.AI AB · <MailLink email="info@tappass.se" /> · Regnbågsvägen 5B,
          141 32 Huddinge, Sweden.
        </p>
      </LegalSection>
    </LegalPage>
  );
}