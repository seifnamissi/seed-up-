import { HeroSection } from '@/components/public/HeroSection';
import { StatsSection } from '@/components/public/StatsSection';
import { HowItWorks } from '@/components/public/HowItWorks';
import { FeaturedProjects } from '@/components/public/FeaturedProjects';
import { Testimonials } from '@/components/public/Testimonials';
import { CTASection } from '@/components/public/CTASection';
import { TestModeNotice } from '@/components/public/TestModeNotice';

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <TestModeNotice />
      <HeroSection />
      <StatsSection />
      <HowItWorks />
      <FeaturedProjects />
      <Testimonials />
      <CTASection />
    </div>
  );
}
