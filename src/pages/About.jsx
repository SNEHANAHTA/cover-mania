import AboutHero from '../components/about/AboutHero';
import AboutRoots from '../components/about/AboutRoots';
import AboutFeatures from '../components/about/AboutFeatures';
import AboutStats from '../components/about/AboutStats';
import AboutNotice from '../components/about/AboutNotice';
import AboutMissionVision from '../components/about/AboutMissionVision';
import AboutCta from '../components/about/AboutCta';
import './About.css';

const About = () => (
  <div className="about-page">
    <AboutHero />
    <AboutRoots />
    <AboutFeatures />
    <AboutStats />
    <AboutNotice />
    <AboutMissionVision />
    <AboutCta />
  </div>
);

export default About;
