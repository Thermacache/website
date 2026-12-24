import { Link } from 'react-router'
import './pages.css'
import './legal.css'

// Draft website terms. Text in [square brackets] is a placeholder the site owner must fill in.
export default function Terms() {
  return (
    <section className="band page-head">
      <div className="wrap legal">
        <p className="legal-draft" role="note">Draft for review — not legal advice. Last updated: 24 Dec 2026.</p>
        <p className="kicker">Legal</p>
        <h1>Terms of Use</h1>
        <p>
          These terms govern your use of this website, operated by [Business legal name], [Registered address], India
          (“ThermaCache AI”, “we”, “us”). By using the site you agree to them. If you do not agree, please do not use the site.
        </p>

        <h2>1. Who may use the site</h2>
        <p>
          The site is intended for businesses and people aged 18 or over. If you use it on behalf of an organisation, you confirm
          you are authorised to do so.
        </p>

        <h2>2. Information only</h2>
        <p>
          ThermaCache is in development. Everything on this site, including descriptions, diagrams and figures, is provided for
          general information. Figures are labelled by evidence type and some are targets or simulations rather than
          measurements. Nothing on the site is an offer, a guarantee of performance, or professional advice.
        </p>

        <h2>3. Pilot requests</h2>
        <p>
          Sending the pilot form registers interest only. It does not create a contract or oblige either side to anything. Any
          pilot, evaluation or purchase will be covered by a separate written agreement. Please give accurate details and do not
          send confidential information through the form.
        </p>

        <h2>4. Acceptable use</h2>
        <ul>
          <li>Do not attempt to gain unauthorised access to the site, its servers or any connected system.</li>
          <li>Do not interfere with the site’s operation, overload it, or bypass its security or rate limits.</li>
          <li>Do not submit spam, false information, or content that is unlawful or infringes anyone’s rights.</li>
          <li>Do not use automated tools to scrape the site in a way that harms its availability.</li>
        </ul>

        <h2>5. Intellectual property</h2>
        <p>
          The site, its content, design, text, graphics and the ThermaCache name and logo belong to [Business legal name] or its
          licensors and are protected by law. You may view and share links to the site for personal or internal business use.
          You may not copy, modify or republish its content without our written permission, except where a separate licence
          (for example, an open-source licence on a published repository) expressly allows it.
        </p>

        <h2>6. Third-party links</h2>
        <p>The site links to other websites, such as GitHub. We are not responsible for their content or practices.</p>

        <h2>7. Disclaimer</h2>
        <p>
          The site is provided “as is” and “as available”. To the extent the law allows, we disclaim all warranties, express or
          implied, including fitness for a particular purpose, accuracy and non-infringement, and we do not promise the site will
          be uninterrupted or error-free.
        </p>

        <h2>8. Limitation of liability</h2>
        <p>
          To the extent the law allows, we are not liable for any indirect, incidental, special or consequential loss, or loss of
          profit, data or goodwill, arising from your use of the site. Nothing in these terms limits liability that cannot be
          limited by law.
        </p>

        <h2>9. Privacy</h2>
        <p>Our <Link to="/privacy">Privacy Policy</Link> explains how we handle personal data.</p>

        <h2>10. Governing law</h2>
        <p>
          These terms are governed by the laws of India. The courts at [City], India have exclusive jurisdiction, without
          affecting any mandatory consumer-protection rights you have where you live.
        </p>

        <h2>11. Changes and contact</h2>
        <p>
          We may update these terms; the date at the top shows the latest version. Questions: <b>[Contact email]</b>.
        </p>
      </div>
    </section>
  )
}
