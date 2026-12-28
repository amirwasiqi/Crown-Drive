import LegalPage from '../../components/legal/LegalPage';

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Service"
      eyebrow="The agreement"
      updated="January 2026"
      intro="These terms govern your use of the Crown Drive platform, our rental fleet, vehicle sales and online shop. By creating an account or completing a booking you accept them."
      sections={[
        {
          id: 'platform',
          title: 'The platform',
          paragraphs: [
            'Crown Drive operates a digital automotive platform that connects customers with rental vehicles, vehicles for sale, automotive products and related concierge services across our branch network.',
            'We may update features, inventory and pricing at any time. Material changes to these terms are announced on this page with a revised date.',
          ],
        },
        {
          id: 'eligibility',
          title: 'Eligibility and accounts',
          bullets: [
            'You must be at least 21 years old to rent a vehicle and at least 18 to create an account or purchase products.',
            'You are responsible for keeping your credentials confidential and for all activity under your account.',
            'Accurate identity, licence and payment information is required; false details may void a booking without refund.',
          ],
        },
        {
          id: 'rentals',
          title: 'Rentals and reservations',
          paragraphs: [
            'A reservation is a request that becomes binding once confirmed and paid. Vehicles are described in good faith, and minor variation in trim or colour may occur.',
            'Rental pricing includes the base rate, selected protection, extras, delivery and applicable taxes, all itemised before checkout. Deposits are refunded after a satisfactory return inspection.',
          ],
          bullets: [
            'Fuel, mileage, smoking and cleaning policies are shown at booking and in the rental agreement.',
            'Late returns may incur hourly fees at the published rate.',
            'Cancellations inside the published window may forfeit part of the deposit.',
          ],
        },
        {
          id: 'sales',
          title: 'Vehicle sales',
          paragraphs: [
            'Vehicles offered for sale are subject to prior sale and inspection. A deposit reserves a vehicle for a limited period and is applied to the purchase price.',
            'Unless expressly stated, vehicles are sold with the manufacturer warranty remaining and any additional coverage described in the listing.',
          ],
        },
        {
          id: 'shop',
          title: 'Shop orders',
          paragraphs: [
            'Product availability is confirmed at checkout. Prices, shipping thresholds and taxes are calculated using the settings in force at the time of order.',
            'Risk passes on delivery. Report damaged or incorrect items within 48 hours so we can arrange a replacement or refund.',
          ],
        },
        {
          id: 'payments',
          title: 'Payments and refunds',
          paragraphs: [
            'Payments are processed by Stripe, PayPal or our configured provider. We never store full card numbers on our servers.',
            'Approved refunds are returned to the original payment method, typically within five to ten business days depending on your bank.',
          ],
        },
        {
          id: 'conduct',
          title: 'Acceptable use',
          bullets: [
            'Do not attempt to disrupt, scrape or reverse engineer the platform.',
            'Do not submit unlawful, abusive or misleading content through forms or reviews.',
            'Fraudulent payments or identity misuse may be reported to the relevant authorities.',
          ],
        },
        {
          id: 'liability',
          title: 'Limitation of liability',
          paragraphs: [
            'To the fullest extent permitted by law, Crown Drive is not liable for indirect or consequential loss arising from platform use. Nothing in these terms excludes liability for death, personal injury caused by negligence, or fraud.',
          ],
        },
        {
          id: 'law',
          title: 'Governing law',
          paragraphs: [
            'These terms are governed by the laws of the State of California, without regard to conflict-of-law rules. Disputes are resolved in the courts of Los Angeles County, subject to any mandatory consumer protections.',
          ],
        },
      ]}
    />
  );
}
