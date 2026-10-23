import { Component } from 'solid-js';
import Hero from '../components/sections/Hero';
import Mission from '../components/sections/Mission';
import LeagueInformation from '../components/sections/LeagueInformation';
import Sponsors from '../components/sections/Sponsors';
import RegisterCTA from '../components/sections/RegisterCTA';

const Home: Component = () => {
  return (
    <div class="flex flex-col">
      <Hero />
      <Mission />
      <LeagueInformation />
      <Sponsors />
      <RegisterCTA />
    </div>
  );
};

export default Home;
