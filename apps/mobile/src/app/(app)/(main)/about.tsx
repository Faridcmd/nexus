import Constants from "expo-constants";
import { useAuth } from "@/auth";
import { SITE_PAGES } from "@/links";
import { Page, Row, Section } from "@/list";
import { open } from "@/markdown";

/**
 * About, under App: the site's support, privacy and terms pages in Safari (App Review 5.1.1(i), 5.6), when the
 * sign-in expires, and the app's version. Moved here from Settings' foot.
 */
export default function About() {
  const { expiresAt } = useAuth();
  return (
    <Page>
      <Section>
        <Row icon="support" bareIcon label="Legacy service support" detail="Opens the inherited service website" onPress={() => open(SITE_PAGES.support)} accessibilityRole="link" accessibilityHint="Opens the inherited service website in Safari" />
        <Row icon="privacy" bareIcon label="Legacy service privacy policy" detail="Not ALPHA’s privacy policy" onPress={() => open(SITE_PAGES.privacyPolicy)} accessibilityRole="link" accessibilityHint="Opens the inherited service privacy policy in Safari" />
        <Row icon="terms" bareIcon label="Legacy service terms" detail="Not ALPHA’s terms" onPress={() => open(SITE_PAGES.terms)} accessibilityRole="link" accessibilityHint="Opens the inherited service terms in Safari" />
      </Section>
      <Section>
        {expiresAt ? <Row label="Signed in until" value={new Date(expiresAt).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })} /> : null}
        <Row label="Version" value={Constants.expoConfig?.version ?? ""} />
      </Section>
    </Page>
  );
}
