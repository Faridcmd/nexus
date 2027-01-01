import { Row, Section, useWeb, Waiting } from '@/features/settings'
import { useDesktop } from '@/models/desktop'
import { UpdateRows } from './UpdateRows'

/** Which Nexus this is, how it gets the next one, and what a customer signs. */
export function About() {
  const state = useDesktop((s) => s.state)
  const { openUrl } = useWeb()
  if (!state) return <Waiting />
  return (
    <>
      <UpdateRows state={state} />
      <Section title="Legal">
        <Row anchor="privacy-policy" label="Legacy service privacy policy" hint="This is the inherited service's policy, not ALPHA's." away open={() => openUrl('https://nexus.inc/legal/privacy')} />
        <Row anchor="terms" label="Legacy service customer terms" hint="These are the inherited service's terms, not ALPHA's." away open={() => openUrl('https://nexus.inc/legal/customer-terms')} />
      </Section>
    </>
  )
}
