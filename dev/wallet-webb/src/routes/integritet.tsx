import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/integritet")({
  head: () => ({
    meta: [
      { title: "Integritetspolicy — TapPass" },
      {
        name: "description",
        content:
          "TapPass integritetspolicy. Vilka uppgifter vi samlar in, lagring, dina rättigheter och hur du raderar din data.",
      },
      { property: "og:title", content: "Integritetspolicy — TapPass" },
      {
        property: "og:description",
        content:
          "Vilka uppgifter vi samlar in, lagring, dina rättigheter och hur du raderar din data.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/integritet` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/integritet` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/integritet` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/privacy` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/privacy` },
    ],
  }),
  component: IntegritetPage,
});

function IntegritetPage() {
  return (
    <LegalPage
      lang="sv"
      title="Integritetspolicy för TapPass"
      backLabel="Tillbaka till startsidan"
      updatedLine={<>Senast uppdaterad: 29 december 2026.</>}
    >
      <LegalSection title="1. Personuppgiftsansvarig">
        <p>
          TapPass tillhandahålls av Folde.AI AB, som ansvarar för behandlingen nedan.
          Kontakt: <MailLink email="info@tappass.se" />.
        </p>
      </LegalSection>

      <LegalSection title="2. Vilka uppgifter vi samlar in">
        <p>
          TapPass är byggd för att fungera utan konto och utan att identifiera dig
          personligen. Vi samlar in:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Enhets-ID (Device ID): en anonym identifierare som skapas på din enhet så
            att dina stämplar och belöningar känns igen mellan sessioner. Den är inte
            kopplad till namn, e-post eller telefonnummer.
          </li>
          <li>
            Användningsdata kopplad till tjänsten: register över stämplingar och
            inlösta belöningar (vilket café och när), för att räkna stämplar och
            verifiera belöningar.
          </li>
          <li>
            Dagens hjul: när du snurrar sparar vi resultatet och eventuell bonus
            (vilket ställe och när den går ut), kopplat till enhets-ID:t, så att du kan
            snurra en gång per dag och få bonusen vid nästa stämpling. Staden du väljer
            sparas bara på din telefon. Den skickas med när du snurrar, för att välja
            ställen, men lagras inte hos oss.
          </li>
          <li>
            Bjud in en vän: din personliga kod och, om du har angett en väns kod, vem som bjöd in dig, när du stämplade första gången och hos vilket ställe stämplarna gavs – kopplat till enhets-ID:na. Den som bjöd in dig får veta att du har stämplat och hos vilket ställe, men inte vem du är. Koden delar du själv; vi får aldrig tillgång till dina kontakter.
          </li>
          <li>
            Stämpelkortet på webben: om du stämplar på tappass.se utan appen sparar vi ett
            slumpat webb-ID i en kaka (tp_web) i din webbläsare, i upp till 400 dagar efter
            senaste användningen. Det fungerar som enhets-ID:t och används bara för att känna
            igen ditt kort.
          </li>
          <li>
            Google Wallet: bara om du själv sparar kortet där skickar vi kortets innehåll
            till Google – ställets namn och färg, dina stämplar och belöningar, eventuell kod
            och en länk till kortet. Inget namn, ingen e-post och inget telefonnummer. Google
            behandlar uppgifterna enligt sin egen integritetspolicy.
          </li>
          <li>
            Apple Wallet: bara om du själv sparar kortet där hämtar din iPhone kortet från oss.
            Vi sparar då det id och den aviseringsadress som Wallet skickar, så att kortet kan
            uppdateras. När kortet ändras skickar vi en tom avisering via Apple, utan stämplar
            eller belöningar. Tar du bort kortet i Wallet tas uppgifterna bort hos oss.
          </li>
          <li>
            Flytta till appen: om du flyttar stämplarna från webben till appen kopplar vi ihop
            webbläsarens id och dina Wallet-kort med appens id, så att alla visar samma stämplar.
          </li>
          <li>
            Öppna kortet: när du öppnar länken på ditt Wallet-kort kopplar vi webbläsarens id till
            kortet. Har webbläsaren egna stämplar frågar vi först om korten ska slås ihop.
          </li>
        </ul>
        <p>
          Vi samlar INTE in namn, e-post, telefonnummer, adress, platsdata, kontakter,
          foton eller betalningsuppgifter. Vi använder ingen skärmvisnings- eller
          beteendeanalys.
        </p>
      </LegalSection>

      <LegalSection title="3. Ändamål och laglig grund">
        <p>
          Uppgifterna behandlas enbart för att leverera lojalitetstjänsten — registrera
          stämplar, lösa in belöningar och, om du använder dem, Dagens hjul, Bjud in en vän, stämpelkortet på webben, Google Wallet och Apple Wallet. Laglig grund är vårt berättigade intresse
          (artikel 6.1 f GDPR) av att tillhandahålla den funktion du efterfrågar. Vi
          använder aldrig uppgifterna för marknadsföring, annonsering eller profilering.
        </p>
      </LegalSection>

      <LegalSection title="4. Delning och lagring">
        <p>
          Uppgifterna lagras hos vår databasleverantör Supabase (personuppgiftsbiträde)
          på servrar inom EU (Stockholm, Sverige). Stämpelkortet på webben körs på
          tappass.se hos vår webbleverantör Lovable; webb-ID:t passerar där på väg till
          databasen, men vi sparar det inte där. Vi säljer inte dina uppgifter och delar
          dem inte med tredje part för deras egna ändamål. Om du sparar kortet i Google
          Wallet delas kortets innehåll med Google (se punkt 2), som kan behandla det
          utanför EU/EES. Om du sparar kortet i Apple Wallet går aviseringarna om att
          kortet har ändrats via Apple, som också kan behandla aviseringsadressen utanför
          EU/EES. I övrigt lagras uppgifterna bara inom EU/EES.
        </p>
      </LegalSection>

      <LegalSection title="5. Lagringstid">
        <p>
          Uppgifterna sparas så länge det behövs för att tillhandahålla tjänsten. Du
          kan när som helst radera all din data (se punkt 7).
        </p>
      </LegalSection>

      <LegalSection title="6. Dina rättigheter">
        <p>
          Enligt GDPR har du rätt till tillgång, rättelse, radering, begränsning,
          invändning och dataportabilitet. Din data kopplas enbart till enhetens anonyma
          ID. Du har rätt att lämna klagomål till Integritetsskyddsmyndigheten (IMY).
        </p>
      </LegalSection>

      <LegalSection title="7. Radera din data">
        <p>
          Du kan radera all din data genom att kontakta oss på{" "}
          <MailLink email="info@tappass.se" />, så raderar vi allt som är kopplat
          till din enhet. Mer information finns på{" "}
          <Link
            to="/radera-data"
            className="underline underline-offset-2 hover:text-[var(--espresso)]"
          >
            tappass.se/radera-data
          </Link>
          .
        </p>
        <p>
          Kakan på webben kan du själv ta bort i webbläsarens inställningar, och ett kort
          i Google Wallet eller Apple Wallet tar du bort där. Vill du att vi också raderar
          stämplarna som hör till kortet, kontakta oss.
        </p>
      </LegalSection>

      <LegalSection title="8. Ändringar">
        <p>
          Vi kan uppdatera denna policy. Väsentliga ändringar publiceras här med nytt
          datum.
        </p>
      </LegalSection>

      <LegalSection title="9. Kontakt">
        <p>
          Folde.AI AB — <MailLink email="info@tappass.se" />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
