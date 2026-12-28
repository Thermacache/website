import Story from '../sections/Story'
import { Founder, PilotBand, Roadmap, Status } from '../sections/Sections'

export default function Home() {
  return (
    <>
      <Story />
      <Status />
      <Roadmap />
      <PilotBand />
      <Founder />
    </>
  )
}
