import { Nav } from "./Nav";
import { OfferBar } from "./OfferBar";
import { Hero } from "./Hero";
import { Wallets } from "./Wallets";
import { MerchantDemo } from "./MerchantDemo";
import { SocialProof, Problem, HowItWorks } from "./MidSections";
import { ProductTabs } from "./ProductTabs";
import { Pricing } from "./Pricing";
import { Compare } from "./Compare";
import { Faq } from "./Faq";
import { ForCustomers, CtaOrder, Footer } from "./EndSections";
import { NoiseOverlay } from "./effects";
import { useCampaign } from "../../lib/campaign";

export function HomePage() {
  const offer = useCampaign();
  return (
    <div
      className={`relative min-h-screen overflow-x-hidden bg-[var(--canvas)] text-[var(--espresso)] ${offer ? "offer-on" : ""}`}
    >
      <NoiseOverlay />
      {offer && <OfferBar />}
      <Nav />
      <main>
        <Hero />
        <Wallets />
        <MerchantDemo />
        <SocialProof />
        <Problem />
        <HowItWorks />
        <ProductTabs />
        <Pricing />
        <Compare />
        <Faq />
        <ForCustomers />
        <CtaOrder />
      </main>
      <Footer />
    </div>
  );
}
