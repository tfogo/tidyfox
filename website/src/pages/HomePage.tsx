import HeroSection from '../components/home/HeroSection'
import FeatureTour from '../components/home/FeatureTour'
import OpenSourceSection from '../components/home/OpenSourceSection'
import FaqSection from '../components/home/FaqSection'
import FinalCtaSection from '../components/home/FinalCtaSection'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeatureTour />
      <OpenSourceSection />
      <FaqSection />
      <FinalCtaSection />
    </>
  )
}
