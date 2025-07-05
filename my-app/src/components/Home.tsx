import { Box } from '@chakra-ui/react'
import Navbar from './Navbar'
import HeroSection from './HeroSection'
import CommunitySection from './CommunitySection'
import DoctorsSection from './DoctorsSection'
import QuizzesSection from './QuizzesSection'
import Testimonials from './Testimonials'
import CallToAction from './CallToAction'
import Footer from './Footer'

const Home = () => {
  return (
    <Box>
      <Navbar />
      <HeroSection />
      <CommunitySection />
      <DoctorsSection />
      <QuizzesSection />
      <Testimonials />
      <CallToAction />
      <Footer />
    </Box>
  )
}

export default Home
