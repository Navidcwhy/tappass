import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/kopvillkor")({
  head: () => ({
    meta: [
      { title: "Köp- och betalvillkor — TapPass" },
      {
        name: "description",
        content:
          "Köp- och betalvillkor för TapPass. Appen är gratis i dag; framtida köp i appen sker via Apple. TapPass för butiker säljs mot faktura.",
      },
      { property: "og:title", content: "Köp- och betalvillkor — TapPass" },
      {
        property: "og:description",
        content:
          "Appen är gratis i dag; framtida köp i appen sker via Apple. TapPass för butiker säljs mot faktura.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/kopvillkor` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/kopvillkor` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/kopvillkor` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/purchase-terms` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/purchase-terms` },
    ],
  }),
  component: PurchaseTermsSv,
});

function PurchaseTermsSv() {
  return (
    <LegalPage
      lang="sv"
      title="Köp- och betalvillkor för TapPass"
      backLabel="Tillbaka till startsidan"
      updatedLine={<>Senast uppdaterad: 27 december 2026.</>}
    >
      <LegalSection title="1. Allmänt">
        <p>
          TapPass tillhandahålls av Folde.AI AB, org.nr 559573-1372,
          Regnbågsvägen 5B, 141 32 Huddinge, Sverige. E-post:{" "}
          <MailLink email="info@tappass.se" />. (Folde.AI AB har identifierat sig som
          näringsidkare/"trader" enligt EU:s Digital Services Act.)
        </p>
      </LegalSection>

      <LegalSection title="2. Appen är gratis i dag">
        <p>
          TapPass-appen är gratis att ladda ner och använda. I dagsläget innehåller
          appen inga köp i appen (in-app purchases).
        </p>
      </LegalSection>

      <LegalSection title="3. Framtida köp i appen">
        <p>
          Vissa funktioner eller visst innehåll kan i framtiden komma att erbjudas
          som köp i appen (In-App Purchases). Priser visas i så fall i appen innan
          köp och inkluderar tillämplig moms. Sådana köp genomförs och faktureras via
          Apple App Store enligt Apples villkor; vi lagrar inte dina betal- eller
          kortuppgifter — dessa hanteras av Apple. För digitalt innehåll som
          levereras omedelbart kan ångerrätten upphöra när leveransen påbörjats med
          ditt samtycke, i enlighet med svensk och EU:s konsumentlagstiftning.
          Återbetalningar hanteras enligt Apples rutiner via{" "}
          <ExternalLink href="https://support.apple.com/">
            https://support.apple.com/
          </ExternalLink>
          .
        </p>
      </LegalSection>

      <LegalSection title="4. Köp av TapPass för butiker">
        <p>
          TapPass för butiker och caféer säljs av Folde.AI AB utanför appen, till
          företag, mot faktura. Alla priser anges inklusive moms. Månadspriset är
          459 kr inkl. moms per ställe. För kedjor (från 2 ställen under samma namn
          eller koncern) är priset 399, 359 respektive 319 kr/mån inkl. moms per
          ställe för 2–4, 5–9 respektive 10 eller fler ställen.
        </p>
        <p>
          Startavgiften är 200 kr inkl. moms (engångsavgift) per ställe; för kedjor
          tas en startavgift ut för hela kedjan. Startavgiften omfattar
          administration, uppsättning av butikspanelen, ett uppstartsmöte på cirka
          15 minuter samt att Folde.AI AB tillhandahåller en NFC-stämpel med
          TapPass-logotypen per ställe, som levereras till den adress som anges vid
          beställning. Startavgiften är inte ett köp av stämpeln.
        </p>
        <p>
          De första 30 dagarna är en kostnadsfri provperiod. Efter provperioden
          skickas den första fakturan, där även startavgiften debiteras. Ingen
          bindningstid gäller. Betalning sker mot faktura enligt angivna
          betalningsvillkor.
        </p>
        <p>
          <strong>Erbjudande till och med 31 januari 2027.</strong> Butiker som
          beställer TapPass senast den 31 januari 2027 får de två första månaderna
          kostnadsfritt, i stället för provperioden på 30 dagar. Den första
          fakturan, där startavgiften ingår, skickas när de två månaderna är slut.
        </p>
        <p>
          <strong>Stämpeln.</strong> Stämpeln ägs av Folde.AI AB. Butiken får använda
          stämpeln så länge avtalet gäller men köper den inte. Butiken får inte
          överlåta, hyra ut, ändra eller programmera om stämpeln.
        </p>
        <p>
          Butiken ansvarar för stämpeln medan den finns hos butiken. Om stämpeln
          försvinner eller går sönder av annat skäl än normalt slitage eller
          fabrikationsfel debiteras 249 kr inkl. moms för en ersättningsstämpel.
        </p>
        <p>
          När avtalet upphör stänger Folde.AI AB av stämpeln i tjänsten. Butiken ska
          återlämna stämpeln inom 30 dagar enligt Folde.AI AB:s anvisningar, och
          Folde.AI AB har rätt att hämta tillbaka den. Återlämnas stämpeln inte
          debiteras 249 kr inkl. moms.
        </p>
      </LegalSection>

      <LegalSection title="5. Kampanj- och bonusstämplar hos anslutna butiker">
        <p>
          Genom att ansluta till TapPass godkänner butiken att Folde.AI AB när som helst, och i den omfattning Folde.AI AB bestämmer, får dela ut kampanj- och bonusstämplar som gäller hos butiken – till exempel dubbelstämplar via Dagens hjul, två extra stämplar var till en ny kund och den som bjöd in den när den nya kunden stämplar första gången (Bjud in en vän), andra kampanjer eller kompensation till kunder.
        </p>
        <p>
          Butiken ska godta sådana stämplar på samma sätt som vanliga stämplar och står
          för de belöningar som kunderna får, utan ersättning från Folde.AI AB.
        </p>
        <p>
          Folde.AI AB får också ta bort eller justera stämplar och bonusar, till exempel
          vid fusk, tekniska fel eller när en bonus har gått ut.
        </p>
        <p>
          Butiken kan be Folde.AI AB att stänga av Dagens hjul eller inbjudningsstämplar hos butiken. Stämplar och bonusar som redan har delats ut gäller då fortfarande.
        </p>
        <p>Kampanj- och bonusstämplar redovisas för butiken i butikspanelen.</p>
      </LegalSection>

      <LegalSection title="6. Reklamation och support">
        <p>
          Fel eller brister i tjänsten, digitalt innehåll eller levererat material
          anmäls till <MailLink email="info@tappass.se" />. Konsumenter har rätt att
          reklamera fel enligt tvingande konsumentskyddslagstiftning; för
          företagskunder gäller de villkor som avtalats.
        </p>
      </LegalSection>

      <LegalSection title="7. Tvistlösning för konsumenter">
        <p>
          Vid tvist kan konsumenter vända sig till Allmänna reklamationsnämnden
          (ARN), Box 174, 101 23 Stockholm,{" "}
          <ExternalLink href="https://www.arn.se">www.arn.se</ExternalLink>.
        </p>
      </LegalSection>

      <LegalSection title="8. Tillämplig lag">
        <p>
          Svensk lag tillämpas. Tvist prövas av svensk allmän domstol, med förbehåll
          för tvingande konsumentskyddsregler.
        </p>
      </LegalSection>

      <LegalSection title="9. Kontakt">
        <p>
          Folde.AI AB · <MailLink email="info@tappass.se" /> · Regnbågsvägen 5B,
          141 32 Huddinge, Sverige.
        </p>
      </LegalSection>
    </LegalPage>
  );
}