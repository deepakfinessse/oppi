import React, { useState } from 'react'
import Navbar from '../../components/Navbar/Navbar'
import Hero from '../../components/Hero/Hero'
import Quote from '../../components/Quote/Quote'
import WhyParticipate from '../../components/WhyParticipate/WhyParticipate'
import Rules from '../../components/Rules/Rules'
import Jury from '../../components/Jury/Jury'
import CTA from '../../components/CTA/CTA'
import Footer from '../../components/Footer/Footer'
import RegistrationClosedModal from '../../components/RegistrationClosedModal/RegistrationClosedModal'

const Home = () => {
  const [showClosedModal, setShowClosedModal] = useState(false);

  return (
    <div className="home-page">
      <Navbar onApplyClick={() => setShowClosedModal(true)} />
      <main>
        <Hero onApplyClick={() => setShowClosedModal(true)} />
        <Quote />
        <WhyParticipate />
        <Rules />
        <Jury />
        <CTA onApplyClick={() => setShowClosedModal(true)} />
      </main>
      <Footer />
      <RegistrationClosedModal 
        isOpen={showClosedModal} 
        onClose={() => setShowClosedModal(false)} 
      />
    </div>
  )
}

export default Home;
