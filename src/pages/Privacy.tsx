import { Link } from 'react-router'
import './pages.css'
import './legal.css'

// Draft privacy notice. Text in [square brackets] is a placeholder the site owner must fill in.
export default function Privacy() {
  return (
    <section className="band page-head">
      <div className="wrap legal">
        <p className="legal-draft" role="note">Draft for review — not legal advice. Last updated: 24 Dec 2026.</p>
        <p className="kicker">Legal</p>
        <h1>Privacy Policy</h1>
        <p>
          This policy explains how [Business legal name] (“ThermaCache AI”, “we”, “us”) handles personal data when you visit this
          website or register interest in the ThermaCache pilot programme. It is written to meet India’s Digital Personal Data
          Protection Act, 2023 (DPDP Act) and, where they apply, the EU/UK GDPR and the California Consumer Privacy Act (CCPA/CPRA).
          For DPDP purposes we are the Data Fiduciary; for GDPR purposes we are the controller.
        </p>

        <h2>1. What we collect</h2>
        <ul>
          <li>
            <b>Pilot request form.</b> Your name, work email, company or team, approximate GPU fleet size, serving stack and anything
            you choose to write in the notes field. You give us this directly.
          </li>
          <li>
            <b>Technical data.</b> When you load a page or send the form, our hosting provider processes your IP address, browser
            user-agent and request details to deliver the site, keep it secure and limit abuse. We do not use this to profile you.
          </li>
          <li>
            <b>Stored on your device only.</b> While you fill in the pilot form, your answers are saved in your browser’s local
            storage so they are not lost if you go offline. This stays on your device, is cleared when the form is sent, and you can
            remove it at any time by clearing site data in your browser. If you install the site as an app, a service worker
            stores the site’s files on your device so it works offline.
          </li>
        </ul>
        <p>We do not ask for sensitive data. Please do not include confidential or personal information in the notes field.</p>

        <h2>2. Cookies and tracking</h2>
        <p>
          This site does not set cookies and does not use analytics, advertising or third-party tracking scripts, so there is no
          cookie banner. The browser storage described above is strictly necessary for features you use. If we ever add analytics
          or other non-essential cookies, we will ask for your consent first and update this policy.
        </p>

        <h2>3. Why we use it (purpose and legal basis)</h2>
        <ul>
          <li>To reply to your pilot request, assess fit and arrange a pilot — based on your consent when you submit the form (DPDP Act s.6) and, under GDPR, steps taken at your request before entering a contract.</li>
          <li>To keep the site secure and prevent spam or abuse — a legitimate use / legitimate interest.</li>
          <li>To meet legal obligations, such as responding to lawful requests from authorities.</li>
        </ul>
        <p>We do not sell or rent your personal data, and we do not “share” it for cross-context behavioural advertising (CCPA).</p>

        <h2>4. Who processes it for us (sub-processors)</h2>
        <table className="legal-table">
          <thead><tr><th>Provider</th><th>Purpose</th><th>Location</th></tr></thead>
          <tbody>
            <tr><td>Vercel Inc.</td><td>Website hosting and the server function that receives the form</td><td>United States / global edge network</td></tr>
            <tr><td>Resend</td><td>Delivering the form contents to our inbox by email</td><td>United States</td></tr>
            <tr><td>Supabase Inc.</td><td>Storing pilot requests in a database (only if enabled)</td><td>[Supabase project region]</td></tr>
            <tr><td>[Email provider for our inbox]</td><td>Receiving and replying to your request</td><td>[Region]</td></tr>
          </tbody>
        </table>
        <p>
          Some of these providers process data outside India. We only use providers bound by contractual data-protection terms,
          and we will not transfer data to any country the Government of India restricts under the DPDP Act. For GDPR transfers we
          rely on the providers’ Standard Contractual Clauses or equivalent safeguards.
        </p>

        <h2>5. How long we keep it</h2>
        <p>
          We keep pilot requests for [24 months] after our last contact with you, or until you ask us to delete them, whichever is
          sooner, unless the law requires us to keep them longer. Hosting logs are kept for the provider’s standard retention
          period. The rate-limiting record of your IP address is held only briefly in server memory.
        </p>

        <h2>6. Your rights</h2>
        <p>Depending on where you live, you have the right to:</p>
        <ul>
          <li>access a summary of the personal data we hold about you and how it is processed;</li>
          <li>correct, complete or update it;</li>
          <li>have it erased;</li>
          <li>withdraw your consent at any time (this does not affect processing already done);</li>
          <li>nominate another person to exercise your rights if you die or become incapacitated (DPDP Act);</li>
          <li>receive your data in a portable format, and object to or restrict processing (GDPR);</li>
          <li>know, delete and correct your data, and not be discriminated against for using these rights (CCPA);</li>
          <li>raise a grievance with us, and then complain to the Data Protection Board of India or your local data-protection authority.</li>
        </ul>
        <p>
          To use any of these rights, email <b>[Contact email]</b> from the address you used on the form. We will reply within
          [30] days. We do not have user accounts, so there is nothing to sign in to; we will verify requests by email.
        </p>

        <h2>7. Grievance Officer</h2>
        <p>
          [Grievance officer name]<br />
          [Business legal name], [Registered address]<br />
          Email: [Grievance email]
        </p>

        <h2>8. Children</h2>
        <p>
          This site and the pilot programme are intended for businesses and people aged 18 or over. We do not knowingly collect
          personal data from anyone under 18. Under the DPDP Act, processing a child’s data requires verifiable parental consent;
          if you believe a child has sent us their details, contact us and we will delete them.
        </p>

        <h2>9. Security</h2>
        <p>
          The site is served only over HTTPS, the form endpoint validates and rate-limits submissions, and service credentials are
          kept on the server, never in the browser. No system is perfectly secure; if we become aware of a personal data breach
          we will notify affected people and the Data Protection Board of India as the law requires.
        </p>

        <h2>10. Changes</h2>
        <p>We will post any changes on this page and update the date at the top. Significant changes will be highlighted on the site.</p>

        <p style={{ marginTop: 32 }}>See also our <Link to="/terms">Terms of Use</Link>.</p>
      </div>
    </section>
  )
}
