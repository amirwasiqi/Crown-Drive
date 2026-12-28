import LegalPage from '../../components/legal/LegalPage';

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      eyebrow="Your data"
      updated="January 2026"
      intro="This policy explains what we collect, why we collect it, how long we keep it and the choices you have. It applies to the Crown Drive website, dashboards and communications."
      sections={[
        {
          id: 'collect',
          title: 'Information we collect',
          bullets: [
            'Account details: name, email, phone, language and hashed password.',
            'Booking and order details: vehicles, dates, delivery addresses, licence information and payment status (never full card numbers).',
            'Technical data: IP address, device and browser information, session records and security audit events.',
            'Voluntary submissions: contact messages, sales enquiries and reviews.',
          ],
        },
        {
          id: 'why',
          title: 'Why we use it',
          paragraphs: [
            'We process data to deliver reservations and orders, verify drivers, prevent fraud, provide support, meet legal and tax obligations and improve the experience based on aggregated usage.',
            'With your consent we also send optional marketing about new arrivals and offers. You can opt out at any time.',
          ],
        },
        {
          id: 'cookies',
          title: 'Cookies and similar technology',
          paragraphs: [
            'Essential cookies keep authentication secure and remember your cart. Preference cookies store your chosen language and display options. Analytics cookies, when enabled, help us understand which pages perform well.',
            'You can manage non-essential cookies from the cookie preferences link in the footer. Blocking essential cookies prevents sign-in.',
          ],
        },
        {
          id: 'sharing',
          title: 'Sharing and processors',
          paragraphs: [
            'We share only what is necessary with payment processors, email and SMS providers, cloud hosting, and logistics partners. These processors act on our instructions under contract.',
            'We may disclose information where required by law or to protect the rights, safety and property of Crown Drive, our customers or the public.',
          ],
        },
        {
          id: 'retention',
          title: 'Retention',
          paragraphs: [
            'Booking, invoicing and audit records are retained for the period required by accounting and consumer-protection law. Driver documents are retained while the account is active and for a limited period afterwards.',
            'When data is no longer required it is deleted or irreversibly anonymised.',
          ],
        },
        {
          id: 'rights',
          title: 'Your rights',
          bullets: [
            'Access a copy of the personal data we hold about you.',
            'Correct inaccurate details from your dashboard or by contacting support.',
            'Withdraw consent for marketing or non-essential cookies.',
            'Request deletion where there is no overriding legal obligation to retain the data.',
            'Export your activity using the download tools in your dashboard or by contacting us.',
          ],
        },
        {
          id: 'security',
          title: 'Security',
          paragraphs: [
            'Passwords are hashed with Argon2id. Access tokens are short-lived, refresh tokens rotate, and administrative actions are audited. Private driver documents are served only over authenticated, non-cacheable routes.',
          ],
        },
        {
          id: 'contact',
          title: 'Contact',
          paragraphs: [
            'Privacy questions and data requests can be sent through the contact page or by email to the address published in the footer. We respond within 30 days.',
          ],
        },
      ]}
    />
  );
}
