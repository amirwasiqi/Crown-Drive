import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const en = {
  nav: {
    home: 'Home', rentals: 'Rentals', sales: 'For Sale', products: 'Shop', branches: 'Branches',
    about: 'About', contact: 'Contact', faq: 'FAQ', login: 'Sign in', register: 'Create account',
    dashboard: 'Dashboard', admin: 'Admin', logout: 'Sign out', cart: 'Cart', bookNow: 'Book a car',
  },
  common: {
    explore: 'Explore', viewAll: 'View all', learnMore: 'Learn more', bookNow: 'Book now', enquire: 'Enquire',
    addToCart: 'Add to cart', from: 'From', perDay: '/ day', perMonth: '/ month', search: 'Search',
    filters: 'Filters', clear: 'Clear', apply: 'Apply', loading: 'Loading…', empty: 'Nothing here yet',
    save: 'Save', cancel: 'Cancel', confirm: 'Confirm', back: 'Back', next: 'Next', submit: 'Submit',
    email: 'Email address', password: 'Password', fullName: 'Full name', phone: 'Phone',
    price: 'Price', total: 'Total', status: 'Status', date: 'Date', actions: 'Actions', details: 'Details',
  },
  hero: {
    eyebrow: 'Premium automotive, redefined',
    title1: 'Drive the',
    title2: 'Extraordinary',
    subtitle: 'A curated fleet of the world’s finest vehicles — rent by the day, own for a lifetime, and care for every mile in between.',
    rental: 'Rent a vehicle', browse: 'Browse the collection',
  },
  home: {
    fleetEyebrow: 'The collection', fleetTitle: 'Featured vehicles', fleetText: 'Hand-selected, meticulously maintained and ready when you are.',
    servicesEyebrow: 'What we do', servicesTitle: 'One standard. Every journey.',
    branchesEyebrow: 'Where to find us', branchesTitle: 'Six cities. One obsession.',
    productsEyebrow: 'The shop', productsTitle: 'Care for every detail',
  },
  footer: {
    tagline: 'Rentals, sales and automotive care — delivered with an uncompromising standard.',
    explore: 'Explore', company: 'Company', support: 'Support', legal: 'Legal',
    newsletter: 'Join the list', newsletterText: 'New arrivals, private offers and driving stories. No noise.',
    subscribe: 'Subscribe', rights: 'All rights reserved.',
  },
  auth: {
    welcome: 'Welcome back', welcomeText: 'Sign in to manage bookings, orders and your garage.',
    createTitle: 'Create your account', createText: 'One account for rentals, purchases and everything Crown Drive.',
    noAccount: 'New to Crown Drive?', haveAccount: 'Already have an account?', forgot: 'Forgot password?',
  },
};

const de = {
  nav: { home: 'Start', rentals: 'Miete', sales: 'Verkauf', products: 'Shop', branches: 'Standorte', about: 'Über uns', contact: 'Kontakt', faq: 'FAQ', login: 'Anmelden', register: 'Konto erstellen', dashboard: 'Dashboard', admin: 'Admin', logout: 'Abmelden', cart: 'Warenkorb', bookNow: 'Auto buchen' },
  common: { explore: 'Entdecken', viewAll: 'Alle ansehen', learnMore: 'Mehr erfahren', bookNow: 'Jetzt buchen', enquire: 'Anfragen', addToCart: 'In den Warenkorb', from: 'Ab', perDay: '/ Tag', perMonth: '/ Monat', search: 'Suchen', filters: 'Filter', clear: 'Zurücksetzen', apply: 'Anwenden', loading: 'Lädt…', empty: 'Noch nichts vorhanden', save: 'Speichern', cancel: 'Abbrechen', confirm: 'Bestätigen', back: 'Zurück', next: 'Weiter', submit: 'Senden', email: 'E-Mail', password: 'Passwort', fullName: 'Vollständiger Name', phone: 'Telefon', price: 'Preis', total: 'Gesamt', status: 'Status', date: 'Datum', actions: 'Aktionen', details: 'Details' },
  hero: { eyebrow: 'Premium-Automobile, neu definiert', title1: 'Erlebe das', title2: 'Außergewöhnliche', subtitle: 'Eine kuratierte Flotte der besten Fahrzeuge der Welt — tageweise mieten, fürs Leben kaufen und jeden Kilometer pflegen.', rental: 'Fahrzeug mieten', browse: 'Kollektion ansehen' },
  home: { fleetEyebrow: 'Die Kollektion', fleetTitle: 'Ausgewählte Fahrzeuge', fleetText: 'Handverlesen, sorgfältig gepflegt und bereit, wenn Sie es sind.', servicesEyebrow: 'Was wir tun', servicesTitle: 'Ein Standard. Jede Reise.', branchesEyebrow: 'Wo Sie uns finden', branchesTitle: 'Sechs Städte. Eine Leidenschaft.', productsEyebrow: 'Der Shop', productsTitle: 'Pflege für jedes Detail' },
  footer: { tagline: 'Miete, Verkauf und Autopflege — mit kompromisslosem Anspruch.', explore: 'Entdecken', company: 'Unternehmen', support: 'Support', legal: 'Rechtliches', newsletter: 'Newsletter', newsletterText: 'Neuheiten, private Angebote und Geschichten. Kein Lärm.', subscribe: 'Abonnieren', rights: 'Alle Rechte vorbehalten.' },
  auth: { welcome: 'Willkommen zurück', welcomeText: 'Melden Sie sich an, um Buchungen und Bestellungen zu verwalten.', createTitle: 'Konto erstellen', createText: 'Ein Konto für Miete, Kauf und alles bei Crown Drive.', noAccount: 'Neu bei Crown Drive?', haveAccount: 'Bereits ein Konto?', forgot: 'Passwort vergessen?' },
};

const fr = {
  nav: { home: 'Accueil', rentals: 'Location', sales: 'À vendre', products: 'Boutique', branches: 'Agences', about: 'À propos', contact: 'Contact', faq: 'FAQ', login: 'Connexion', register: 'Créer un compte', dashboard: 'Tableau de bord', admin: 'Admin', logout: 'Déconnexion', cart: 'Panier', bookNow: 'Réserver' },
  common: { explore: 'Explorer', viewAll: 'Tout voir', learnMore: 'En savoir plus', bookNow: 'Réserver', enquire: 'Demander', addToCart: 'Ajouter au panier', from: 'À partir de', perDay: '/ jour', perMonth: '/ mois', search: 'Rechercher', filters: 'Filtres', clear: 'Effacer', apply: 'Appliquer', loading: 'Chargement…', empty: 'Rien pour le moment', save: 'Enregistrer', cancel: 'Annuler', confirm: 'Confirmer', back: 'Retour', next: 'Suivant', submit: 'Envoyer', email: 'E-mail', password: 'Mot de passe', fullName: 'Nom complet', phone: 'Téléphone', price: 'Prix', total: 'Total', status: 'Statut', date: 'Date', actions: 'Actions', details: 'Détails' },
  hero: { eyebrow: 'L’automobile premium, réinventée', title1: 'Vivez l’', title2: 'Extraordinaire', subtitle: 'Une flotte sélectionnée des plus belles voitures du monde — louez à la journée, achetez pour la vie et prenez soin de chaque kilomètre.', rental: 'Louer un véhicule', browse: 'Voir la collection' },
  home: { fleetEyebrow: 'La collection', fleetTitle: 'Véhicules en vedette', fleetText: 'Sélectionnés à la main, entretenus avec soin et prêts quand vous l’êtes.', servicesEyebrow: 'Ce que nous faisons', servicesTitle: 'Un standard. Chaque trajet.', branchesEyebrow: 'Où nous trouver', branchesTitle: 'Six villes. Une obsession.', productsEyebrow: 'La boutique', productsTitle: 'Soigner chaque détail' },
  footer: { tagline: 'Location, vente et entretien — avec une exigence sans compromis.', explore: 'Explorer', company: 'Entreprise', support: 'Assistance', legal: 'Mentions légales', newsletter: 'Newsletter', newsletterText: 'Nouveautés, offres privées et récits. Sans bruit.', subscribe: 'S’abonner', rights: 'Tous droits réservés.' },
  auth: { welcome: 'Bon retour', welcomeText: 'Connectez-vous pour gérer vos réservations et commandes.', createTitle: 'Créer un compte', createText: 'Un compte pour la location, l’achat et tout Crown Drive.', noAccount: 'Nouveau chez Crown Drive ?', haveAccount: 'Déjà un compte ?', forgot: 'Mot de passe oublié ?' },
};

const ar = {
  nav: { home: 'الرئيسية', rentals: 'تأجير', sales: 'للبيع', products: 'المتجر', branches: 'الفروع', about: 'من نحن', contact: 'اتصل بنا', faq: 'الأسئلة', login: 'تسجيل الدخول', register: 'إنشاء حساب', dashboard: 'لوحة التحكم', admin: 'الإدارة', logout: 'تسجيل الخروج', cart: 'السلة', bookNow: 'احجز سيارة' },
  common: { explore: 'استكشف', viewAll: 'عرض الكل', learnMore: 'اعرف المزيد', bookNow: 'احجز الآن', enquire: 'استفسر', addToCart: 'أضف إلى السلة', from: 'ابتداءً من', perDay: '/ يوم', perMonth: '/ شهر', search: 'بحث', filters: 'تصفية', clear: 'مسح', apply: 'تطبيق', loading: 'جارٍ التحميل…', empty: 'لا يوجد شيء بعد', save: 'حفظ', cancel: 'إلغاء', confirm: 'تأكيد', back: 'رجوع', next: 'التالي', submit: 'إرسال', email: 'البريد الإلكتروني', password: 'كلمة المرور', fullName: 'الاسم الكامل', phone: 'الهاتف', price: 'السعر', total: 'الإجمالي', status: 'الحالة', date: 'التاريخ', actions: 'إجراءات', details: 'التفاصيل' },
  hero: { eyebrow: 'السيارات الفاخرة، بمعيار جديد', title1: 'قُد', title2: 'الاستثنائي', subtitle: 'أسطول مختار بعناية من أفضل سيارات العالم — استأجر باليوم، وامتلك مدى الحياة، واعتنِ بكل ميل.', rental: 'استأجر سيارة', browse: 'استكشف المجموعة' },
  home: { fleetEyebrow: 'المجموعة', fleetTitle: 'سيارات مميزة', fleetText: 'مختارة يدويًا، مصانة بدقة وجاهزة عندما تكون أنت جاهزًا.', servicesEyebrow: 'ما نقدمه', servicesTitle: 'معيار واحد. كل رحلة.', branchesEyebrow: 'أين تجدنا', branchesTitle: 'ست مدن. شغف واحد.', productsEyebrow: 'المتجر', productsTitle: 'عناية بكل تفصيل' },
  footer: { tagline: 'تأجير وبيع وعناية بالسيارات — بمعيار لا يقبل المساومة.', explore: 'استكشف', company: 'الشركة', support: 'الدعم', legal: 'قانوني', newsletter: 'القائمة البريدية', newsletterText: 'وافدون جدد وعروض خاصة وقصص قيادة. بلا ضجيج.', subscribe: 'اشترك', rights: 'كل الحقوق محفوظة.' },
  auth: { welcome: 'مرحبًا بعودتك', welcomeText: 'سجّل الدخول لإدارة حجوزاتك وطلباتك.', createTitle: 'أنشئ حسابك', createText: 'حساب واحد للتأجير والشراء وكل ما يخص Crown Drive.', noAccount: 'جديد في Crown Drive؟', haveAccount: 'لديك حساب بالفعل؟', forgot: 'نسيت كلمة المرور؟' },
};

const resources = { en: { translation: en }, de: { translation: de }, fr: { translation: fr }, ar: { translation: ar } };
const saved = localStorage.getItem('autolux_lang');

i18n.use(initReactI18next).init({
  resources,
  lng: saved || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'de', label: 'German', native: 'Deutsch', dir: 'ltr' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
];

export function applyDirection(lang) {
  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  document.documentElement.lang = lang;
  document.documentElement.dir = meta.dir;
}

applyDirection(i18n.language);
export default i18n;
