import Story from '../sections/Story'
import { Architecture, Economics, Evidence, Founder, Limitations, PilotBand, Roadmap, RoutingLab } from '../sections/Sections'

export default function Home() {
  return (
    <>
      <Story />
      <Architecture />
      <RoutingLab />
      <Evidence />
      <Limitations />
      <Economics />
      <Roadmap />
      <PilotBand />
      <Founder />
    </>
  )
}
