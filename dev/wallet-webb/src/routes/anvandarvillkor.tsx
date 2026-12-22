import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, LegalPage, LegalSection, MailLink } from "../components/tappass/LegalPage";

const SITE = "https://tappass.se";

export const Route = createFileRoute("/anvandarvillkor")({
  head: () => ({
    meta: [
      { title: "Användarvillkor — TapPass" },
      {
        name: "description",
        content:
          "Användarvillkor för TapPass-appen: licens, ditt ansvar, stämplar och belöningar, kampanjer, Dagens hjul, Bjud in en vän, tillgänglighet och tillämplig lag.",
      },
      { property: "og:title", content: "Användarvillkor — TapPass" },
      {
        property: "og:description",
        content: "Användarvillkor för TapPass-appen.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/anvandarvillkor` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/anvandarvillkor` },
      { rel: "alternate", hrefLang: "sv", href: `${SITE}/anvandarvillkor` },
      { rel: "alternate", hrefLang: "en", href: `${SITE}/terms` },
      { rel: "alternate", hrefLang: "x-default", href: `${SITE}/terms` },
    ],
  }),
  component: TermsPageSv,
});

function TermsPageSv() {
  return (
    <LegalPage
      lang="sv"
      title="Användarvillkor för TapPass"
      backLabel="Tillbaka till startsidan"
      updatedLine={<>Senast uppdaterad: 22 december 2026.</>}
    >
      <LegalSection title="1. Om tjänsten">
        <p>
          TapPass tillhandahålls av Folde.AI AB, org.nr 559573-1372. TapPass är ett
          digitalt stämpelkort där du samlar stämplar hos anslutna butiker genom att
          hålla din telefon mot en fysisk NFC-tagg, i appen eller på tappass.se utan
          app, och löser in belöningar med stämpeln eller en kod. Kortet på webben kan
          sparas i Google Wallet eller Apple Wallet. Villkoren gäller både appen och webben.
        </p>
      </LegalSection>

      <LegalSection title="2. Licens">
        <p>
          Din användning av appen omfattas av Apples standardlicensavtal för
          slutanvändare (Apple Standard EULA), tillgängligt på{" "}
          <ExternalLink href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">
            https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
          </ExternalLink>
          . Du får en personlig, icke-överlåtbar rätt att använda appen enligt dessa
          villkor.
        </p>
      </LegalSection>

      <LegalSection title="3. Ditt ansvar">
        <p>
          Du ansvarar för att använda appen på ett lagligt sätt och för att inte försöka manipulera stämplar, bonusar, belöningar, inlösenkoder, Dagens hjul eller inbjudningar – till exempel genom automatiserade anrop, flera enheter, påhittade vänner, ominstallationer eller borttagna kakor för att få fler snurr eller stämplar.
        </p>
      </LegalSection>

      <LegalSection title="4. Stämplar och belöningar">
        <p>
          Stämplar och belöningar tillhandahålls av anslutna butiker, och villkoren för
          en specifik belöning bestäms av respektive butik. Folde.AI AB kan också dela
          ut stämplar och bonusar (se punkt 5–7). Stämplar, bonusar och belöningar
          har inget kontantvärde, kan inte bytas mot pengar och kan inte överlåtas.
        </p>
        <p>
          På webben, utan appen, kan antalet stämplingar per ställe och dag begränsas. I
          dag kan du stämpla högst en gång per ställe och dag på webben.
        </p>
      </LegalSection>

      <LegalSection title="5. Kampanjer och extra stämplar">
        <p>
          Folde.AI AB får när som helst dela ut extra stämplar och bonusar, till exempel
          i kampanjer, via Dagens hjul, när du bjuder in en vän eller som kompensation. Vi bestämmer själva när,
          var och till vem de delas ut. Att du har fått en extra stämpel eller bonus ger
          ingen rätt till fler.
        </p>
      </LegalSection>

      <LegalSection title="6. Dagens hjul – regler">
        <p>
          Dagens hjul är ett gratis dagligt spel i appen som anordnas och bekostas av
          Folde.AI AB. Följande gäller när funktionen finns i din version av appen:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Det är gratis att delta. Du behöver varken handla eller ha några stämplar.</li>
          <li>Du kan snurra en gång per dag. Ett nytt snurr blir tillgängligt kl. 00.00 svensk tid.</li>
          <li>Hjulet har tio fält, varav fyra ger vinst. Vinstchansen är alltså 40 procent per snurr. Utfallet avgörs slumpmässigt av vår server.</li>
          <li>Innan du snurrar väljer du stad. Vid vinst väljer du ett av tre slumpvis utvalda anslutna ställen i den staden.</li>
          <li>Vinsten är en dubbelstämpel: din nästa stämpling hos det valda stället ger två stämplar i stället för en. Butikens vanliga regler för stämpling, till exempel väntetid mellan stämplar, gäller.</li>
          <li>Bonusen gäller vinstdagen och de två följande dagarna, till och med kl. 23.59 svensk tid. Därefter förfaller den utan ersättning.</li>
          <li>Du kan ha högst en aktiv bonus per ställe.</li>
          <li>Om dubbelstämpeln gör ett kort fullt följer den överskjutande stämpeln med till nästa kort.</li>
          <li>Vinster har inget kontantvärde och kan inte bytas, överlåtas eller lösas in mot pengar.</li>
          <li>Vi kan ändra eller avsluta Dagens hjul. Redan vunna bonusar gäller då till och med sitt slutdatum.</li>
          <li>Apple och Google är inte sponsorer av Dagens hjul och är inte inblandade på något sätt.</li>
        </ul>
      </LegalSection>

      <LegalSection title="7. Bjud in en vän – regler">
        <p>
          Bjud in en vän är en kampanj i appen som anordnas och bekostas av Folde.AI AB. Följande gäller när funktionen finns i din version av appen:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Alla användare har en egen kod i appen som de kan dela med vänner.</li>
          <li>Den som är ny i TapPass kan ange en väns kod inom 7 dagar från att appen började användas på telefonen. Varje telefon eller konto kan ange en väns kod en gång. Du kan inte ange din egen kod, och två personer kan inte ange varandras koder.</li>
          <li>När den nya användaren stämplar på riktigt – håller telefonen mot stämpeln hos ett anslutet ställe – inom de 7 dagarna får båda två extra stämplar hos det stället. Har den nya användaren redan stämplat inom de 7 dagarna när koden anges, får båda stämplarna direkt hos det första stället som deltar.</li>
          <li>Att dela eller ange en kod ger inga stämplar i sig. Bonusstämplar, till exempel från Dagens hjul, räknas inte som en riktig stämpling.</li>
          <li>Ett ställe kan avstå från inbjudningsstämplar. Då räknas den första riktiga stämplingen inom de 7 dagarna hos ett ställe som deltar.</li>
          <li>Den som bjuder in får stämplar för högst fem nya användare per 30 dagar. Den nya användaren får sina stämplar ändå.</li>
          <li>Extra stämplar har inget kontantvärde och kan inte bytas, överlåtas eller lösas in mot pengar.</li>
          <li>Vi kan ändra eller avsluta Bjud in en vän. Stämplar som redan har getts finns kvar.</li>
          <li>Apple och Google är inte sponsorer av Bjud in en vän och är inte inblandade på något sätt.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. När stämplar och bonusar kan tas bort">
        <p>Vi får ta bort eller justera stämplar och bonusar när:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>de har registrerats genom fusk, manipulation eller annat missbruk,</li>
          <li>de har registrerats felaktigt på grund av ett tekniskt fel,</li>
          <li>en bonus har passerat sitt slutdatum, eller</li>
          <li>en butik lämnar TapPass. Om möjligt meddelar vi det i appen minst 30 dagar innan butikens kort stängs.</li>
        </ul>
      </LegalSection>

      <LegalSection title="9. Tillgänglighet">
        <p>
          Vi strävar efter att hålla tjänsten tillgänglig men kan inte garantera
          oavbruten drift. Vi kan uppdatera, ändra eller avbryta funktioner.
        </p>
      </LegalSection>

      <LegalSection title="10. Ansvarsbegränsning">
        <p>
          Appen tillhandahålls "i befintligt skick" så långt tillämplig lag tillåter.
          Detta begränsar inte rättigheter som du har som konsument enligt tvingande
          lag.
        </p>
      </LegalSection>

      <LegalSection title="11. Tillämplig lag">
        <p>
          Svensk lag tillämpas. Tvist prövas av svensk allmän domstol, med förbehåll
          för tvingande konsumentskyddsregler.
        </p>
      </LegalSection>

      <LegalSection title="12. Kontakt">
        <p>
          Folde.AI AB · <MailLink email="info@tappass.se" />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
