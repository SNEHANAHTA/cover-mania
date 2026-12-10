import { useMemo } from 'react';
import HomeHero from '../components/home/HomeHero';
import BrandStrip from '../components/home/BrandStrip';
import IntroStats from '../components/home/IntroStats';
import StyleCards from '../components/home/StyleCards';
import { FeaturedPicks, NewDesigns } from '../components/home/ProductSections';
import ModelChips from '../components/home/ModelChips';
import Marquee from '../components/home/Marquee';
import CustomGift from '../components/home/CustomGift';
import WhyBuy from '../components/home/WhyBuy';
import HomeFaq from '../components/home/HomeFaq';
import FinalCta from '../components/home/FinalCta';
import useCatalog from '../hooks/useCatalog';
import './Home.css';

// Home page: same sections and order as covermania.in, each in its own component (src/components/home)
export default function Home() {
  const { catalog, loaded, photoFor, designCount } = useCatalog();

  // Store order is newest first. Featured = the admin's top drops, or the next newest if there are too few.
  const newest = useMemo(() => catalog.slice(0, 8), [catalog]);
  const featured = useMemo(() => {
    const topDrops = catalog.filter((p) => p.isTopDrop);
    return topDrops.length >= 4 ? topDrops : catalog.slice(8, 16);
  }, [catalog]);

  return (
    <div className="hm">
      <HomeHero designCount={designCount} photoFor={photoFor} />
      <BrandStrip />
      <IntroStats designCount={designCount} />
      <StyleCards photoFor={photoFor} />
      <FeaturedPicks products={featured} />
      <ModelChips />
      <Marquee />
      <NewDesigns products={newest} loading={!loaded} />
      <CustomGift photoFor={photoFor} />
      <WhyBuy />
      <HomeFaq />
      <FinalCta />
    </div>
  );
}
