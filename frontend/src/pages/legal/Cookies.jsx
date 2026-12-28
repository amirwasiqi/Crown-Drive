import LegalPage from '../../components/legal/LegalPage';

export default function Cookies() {
  return (
    <LegalPage
      title="Cookie Policy"
      eyebrow="Preferences"
      updated="January 2026"
      intro="Cookies are small files stored by your browser. We use as few as possible: the ones that keep your session secure, remember your choices, and — only if you agree — help us improve the site."
      sections={[
        {
          id: 'essential',
          title: 'Strictly necessary',
          paragraphs: [
            'These cookies cannot be disabled because the platform will not work without them.',
          ],
          bullets: [
            'autolux_rt — rotating refresh token, stored httpOnly and scoped to /api/auth.',
            'autolux_token — short-lived access token kept in local storage for API requests.',
            'autolux_cart — identifies your guest cart so items survive a page refresh.',
          ],
        },
        {
          id: 'preferences',
          title: 'Preferences',
          bullets: [
            'autolux_lang — remembers your language (English, German, French or Arabic).',
            'autolux_dates — remembers the last rental dates you searched.',
          ],
        },
        {
          id: 'analytics',
          title: 'Analytics',
          paragraphs: [
            'Analytics are optional and disabled until you opt in. When enabled they record aggregated page views and performance timings without identifying you personally.',
          ],
        },
        {
          id: 'third',
          title: 'Third-party',
          paragraphs: [
            'Payment providers may set cookies during checkout to prevent fraud. Their use is governed by their own policies. Social login providers set cookies while you complete the OAuth handshake.',
          ],
        },
        {
          id: 'manage',
          title: 'Managing cookies',
          paragraphs: [
            'You can clear or block cookies in your browser settings. Clearing storage signs you out and empties a guest cart. Use the website with cookies enabled for the intended experience.',
          ],
        },
      ]}
    />
  );
}
