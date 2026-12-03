<?php
/**
 * ERAICO — base de connaissances de l'assistant du site.
 * Utilisée par le moteur de réponses intégré (sans IA) et comme contexte pour le mode IA.
 */

const ERAICO_PHONE = '+237671812905';
const ERAICO_PHONE_DISPLAY = '+237 671 81 29 05';

/** Texte de référence donné au modèle d'IA (mode IA). */
function chat_knowledge(): string {
  return <<<TXT
ERAICO (slogan « Innovation Beyond Limits ») est une entreprise camerounaise d'ingénierie qui relie l'énergie, la robotique et l'intelligence artificielle. Bases : Yaoundé et Douala, interventions dans tout le Cameroun. Fondateurs : Guia Emmanuel (Fondateur & PDG), Che Princewill (Co-fondateur & CEO), Christian Nanga (Co-fondateur & CTO).
Contact : WhatsApp et téléphone +237 671 81 29 05 · e-mail contact@eraico.cm · du lundi au vendredi, 8 h – 18 h. Réponse à une demande de devis sous 48 heures ouvrées. Devis gratuit via le formulaire « Demander un devis » du site.

PÔLE ÉNERGIE : centrales et micro-réseaux solaires photovoltaïques, stockage par batteries lithium et hybridation (groupe électrogène), supervision à distance et pilotage de la consommation, audit et efficacité énergétique. Particuliers : kits solaires et stockage domestique. Calendrier type : audit 1–2 semaines, conception et devis 1 semaine, installation 1–4 semaines, puis maintenance continue.
PÔLE ROBOTIQUE : automatisation de lignes et de process, robots mobiles et systèmes autonomes, capteurs IoT et contrôle-commande, formation et kits pédagogiques. Calendrier type : étude 1–2 semaines, prototype 3–6 semaines, intégration sur site 2–6 semaines.
PÔLE INTELLIGENCE ARTIFICIELLE : modèles prédictifs sur les données de l'entreprise, vision par ordinateur et contrôle qualité, assistants et automatisation des flux de travail, hébergement conforme à la loi sur les données personnelles. Calendrier type : cadrage 1–2 semaines, preuve de concept 3–5 semaines, mise en production 2–4 semaines.

SERVICES NUMÉRIQUES (toujours inclus : hébergement, nom de domaine, formation des équipes et maintenance) :
- Création de sites web (vitrine, landing pages, e-commerce avec Mobile Money, SEO et analytics) — dès 2 semaines.
- Applications mobiles Android et iOS (une seule base de code, paiement Orange Money / MTN MoMo, mode hors ligne, notifications) — dès 6 semaines.
- Logiciels de gestion SaaS, ERP, CRM, point de vente, tableaux de bord en temps réel, accès multi-utilisateurs sécurisé — dès 4 semaines.
- Automatisation des tâches par l'IA : chatbots WhatsApp et site web, traitement automatique de documents, intégration aux outils existants — dès 1 semaine.

PROFILS : particuliers (solaire, vidéosurveillance et alarmes intelligentes, domotique), entreprises (automatisation d'usine et de logistique, réduction des coûts, IA dans les processus), institutions (infrastructures et éclairage intelligents, résilience énergétique des communes, transformation numérique).
RÉALISATIONS : Optica (logiciel SaaS de gestion pour opticiens : point de vente, stock, dossiers patients, rendez-vous), PharmAply (application reliant patients, pharmacies et livreurs, en développement), Afreelance (plateforme freelances/clients avec Mobile Money), site de Chrine Digital Agency (site vitrine optimisé SEO).
TARIFS : aucun prix public ; chaque projet est chiffré gratuitement après un court échange ou via le formulaire de devis. Paiement Mobile Money possible pour les solutions numériques.
TXT;
}

/**
 * Intentions du moteur intégré. Mots-clés sans accents, en minuscules.
 * actions : whatsapp, call, quote, link:<url>|<libellé>
 */
function chat_intents(): array {
  return [
    'human' => [
      'kw' => ['whatsapp', 'humain', 'conseiller', 'parler a', 'parler avec', 'joindre', 'appeler', 'appel', 'telephone', 'numero', 'contacter', 'contact', 'agent', 'quelqu un', 'human', 'talk to', 'speak', 'call', 'phone', 'person', 'rappeler'],
      'fr' => "Avec plaisir ! Notre équipe vous répond directement sur WhatsApp ou par téléphone au " . ERAICO_PHONE_DISPLAY . " (lun – ven, 8 h – 18 h). Touchez le bouton ci-dessous : votre message sera déjà prêt.",
      'en' => "Of course! Our team answers directly on WhatsApp or by phone at " . ERAICO_PHONE_DISPLAY . " (Mon – Fri, 8am – 6pm). Tap the button below: your message is ready to send.",
      'actions' => ['whatsapp', 'call'], 'next' => ['services', 'price'],
    ],
    'price' => [
      'kw' => ['prix', 'tarif', 'cout', 'combien', 'budget', 'devis', 'cher', 'facture', 'payer', 'price', 'cost', 'quote', 'how much', 'pricing', 'fcfa'],
      'fr' => "Chaque projet est chiffré sur mesure, gratuitement. Pour une estimation rapide, remplissez le formulaire de devis (3 minutes, réponse sous 48 h ouvrées) ou écrivez-nous sur WhatsApp en décrivant votre besoin.",
      'en' => "Every project is priced individually, free of charge. For a quick estimate, fill in the quote form (3 minutes, reply within 48 business hours) or message us on WhatsApp with your needs.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['delay', 'services'],
    ],
    'energy' => [
      'kw' => ['solaire', 'energie', 'panneau', 'batterie', 'coupure', 'electricite', 'courant', 'kit', 'onduleur', 'micro reseau', 'eneo', 'groupe electrogene', 'solar', 'energy', 'battery', 'power', 'outage', 'photovoltai'],
      'fr' => "Notre pôle Énergie conçoit des installations solaires pilotées intelligemment : micro-réseaux et centrales photovoltaïques, batteries lithium (avec hybridation groupe électrogène), supervision à distance et audit énergétique. Pour un particulier comme pour une entreprise, tout commence par un audit (1 à 2 semaines), puis l'installation prend 1 à 4 semaines.",
      'en' => "Our Energy unit designs intelligently managed solar systems: micro-grids and PV plants, lithium batteries (with generator hybridisation), remote monitoring and energy audits. For homes and businesses alike, it starts with an audit (1–2 weeks), then installation takes 1–4 weeks.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['price', 'individual'],
    ],
    'robotics' => [
      'kw' => ['robot', 'robotique', 'automate', 'usine', 'industriel', 'iot', 'capteur', 'drone', 'machine', 'production', 'robotics', 'factory', 'sensor'],
      'fr' => "Notre pôle Robotique automatise vos lignes et vos process : robots mobiles et systèmes autonomes, capteurs IoT, contrôle-commande, ainsi que des formations et kits pédagogiques. Un projet type : étude (1–2 semaines), prototype (3–6 semaines), intégration sur site (2–6 semaines).",
      'en' => "Our Robotics unit automates your lines and processes: mobile robots and autonomous systems, IoT sensors, control systems, plus training and educational kits. A typical project: study (1–2 weeks), prototype (3–6 weeks), on-site integration (2–6 weeks).",
      'actions' => ['quote', 'whatsapp'], 'next' => ['ai', 'price'],
    ],
    'ai' => [
      'kw' => ['intelligence artificielle', ' ia ', 'ia', 'ai', 'chatbot', 'vision', 'predict', 'machine learning', 'donnees', 'data', 'gpt', 'assistant', 'artificial intelligence'],
      'fr' => "Notre pôle Intelligence artificielle crée des modèles prédictifs sur vos données, de la vision par ordinateur (contrôle qualité, comptage), des assistants et chatbots (WhatsApp, site web) et des automatisations de vos flux de travail. Une preuve de concept se réalise en 3 à 5 semaines.",
      'en' => "Our AI unit builds predictive models on your data, computer vision (quality control, counting), assistants and chatbots (WhatsApp, website) and workflow automation. A proof of concept takes 3 to 5 weeks.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['automation', 'price'],
    ],
    'web' => [
      'kw' => ['site', 'internet', 'site web', 'site internet', 'site vitrine', 'website', 'web', 'e commerce', 'ecommerce', 'boutique', 'landing', 'seo', 'referencement', 'wordpress', 'google'],
      'fr' => "Nous créons des sites vitrines, boutiques en ligne avec Mobile Money et plateformes sur mesure : rapides, bilingues et optimisés pour Google. Délai : dès 2 semaines. Hébergement, nom de domaine, formation et maintenance sont inclus.",
      'en' => "We build showcase websites, online shops with Mobile Money and custom platforms: fast, bilingual and optimised for Google. Lead time: from 2 weeks. Hosting, domain name, training and maintenance are included.",
      'actions' => ['quote', 'whatsapp', 'link:/#work|works'], 'next' => ['price', 'mobile'],
    ],
    'mobile' => [
      'kw' => ['application', 'appli', 'app', 'android', 'ios', 'iphone', 'play store', 'mobile'],
      'fr' => "Nous développons des applications Android et iOS (une seule base de code) avec paiement Orange Money / MTN MoMo, mode hors ligne et notifications. Délai : dès 6 semaines. Exemple : PharmAply, qui relie patients, pharmacies et livreurs.",
      'en' => "We develop Android and iOS apps (one codebase) with Orange Money / MTN MoMo payments, offline mode and notifications. Lead time: from 6 weeks. Example: PharmAply, connecting patients, pharmacies and couriers.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['price', 'software'],
    ],
    'software' => [
      'kw' => ['logiciel', 'erp', 'saas', 'crm', 'gestion', 'stock', 'facturation', 'caisse', 'point de vente', 'comptabilite', 'inventaire', 'software', 'management', 'invoice', 'inventory'],
      'fr' => "Nous concevons des logiciels de gestion en ligne (SaaS, ERP, CRM, point de vente) pour suivre ventes, stocks, clients, facturation et équipes, avec tableaux de bord en temps réel. Délai : dès 4 semaines. Exemple : Optica, notre logiciel pour opticiens.",
      'en' => "We design online management software (SaaS, ERP, CRM, point of sale) to track sales, stock, customers, invoicing and teams, with real-time dashboards. Lead time: from 4 weeks. Example: Optica, our software for opticians.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['price', 'automation'],
    ],
    'automation' => [
      'kw' => ['automatis', 'automation', 'tache', 'repetitif', 'workflow', 'relance', 'rapport', 'document', 'zapier', 'task'],
      'fr' => "Nous automatisons vos tâches répétitives avec l'IA : relances clients, devis, rapports, traitement de documents, chatbots WhatsApp, intégration à vos outils existants. Premiers résultats dès 1 semaine.",
      'en' => "We automate your repetitive tasks with AI: customer follow-ups, quotes, reports, document processing, WhatsApp chatbots and integration with your existing tools. First results from 1 week.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['ai', 'price'],
    ],
    'services' => [
      'kw' => ['service', 'offre', 'propos', 'faites', 'activite', 'domaine', 'solution', 'what do you', 'offer', 'products'],
      'fr' => "ERAICO intervient sur trois pôles – Énergie (solaire, batteries, audit), Robotique (automatisation, IoT) et Intelligence artificielle – et sur quatre services numériques : sites web, applications mobiles, logiciels de gestion (SaaS, ERP) et automatisation par l'IA. Quel sujet vous intéresse ?",
      'en' => "ERAICO works across three units – Energy (solar, batteries, audits), Robotics (automation, IoT) and Artificial intelligence – and four digital services: websites, mobile apps, management software (SaaS, ERP) and AI automation. Which topic interests you?",
      'actions' => [], 'next' => ['energy', 'web', 'software', 'ai'],
    ],
    'delay' => [
      'kw' => ['delai', 'lead time', 'combien de temps', 'duree', 'quand', 'rapide', 'semaine', 'how long', 'when', 'timeline', 'fast'],
      'fr' => "Délais indicatifs : automatisation dès 1 semaine, site web dès 2 semaines, logiciel de gestion dès 4 semaines, application mobile dès 6 semaines. Pour l'énergie : audit 1–2 semaines puis installation 1–4 semaines. Le calendrier exact est fixé lors du devis.",
      'en' => "Indicative lead times: automation from 1 week, website from 2 weeks, management software from 4 weeks, mobile app from 6 weeks. Energy: audit 1–2 weeks then installation 1–4 weeks. The exact schedule is set in the quote.",
      'actions' => ['quote'], 'next' => ['price', 'human'],
    ],
    'works' => [
      'kw' => ['realisation', 'portfolio', 'reference', 'exemple', 'projet realise', 'client', 'optica', 'pharmaply', 'afreelance', 'work', 'case study'],
      'fr' => "Quelques réalisations : Optica (logiciel de gestion pour opticiens), PharmAply (application patients – pharmacies – livreurs), Afreelance (plateforme freelances avec Mobile Money) et le site de Chrine Digital Agency. Vous pouvez les voir sur la page d'accueil.",
      'en' => "Some of our work: Optica (management software for opticians), PharmAply (patients – pharmacies – couriers app), Afreelance (freelance platform with Mobile Money) and the Chrine Digital Agency website. See them on the home page.",
      'actions' => ['link:/#work|works', 'quote'], 'next' => ['services', 'human'],
    ],
    'about' => [
      'kw' => ['eraico', 'qui etes', 'qui sont', 'entreprise', 'fondateur', 'equipe', 'histoire', 'about', 'who are', 'founder', 'team', 'company'],
      'fr' => "ERAICO est une entreprise camerounaise qui relie l'énergie, la robotique et l'intelligence artificielle, basée à Yaoundé et Douala. Elle a été fondée par Guia Emmanuel (Fondateur & PDG), Che Princewill (CEO) et Christian Nanga (CTO).",
      'en' => "ERAICO is a Cameroonian company connecting energy, robotics and artificial intelligence, based in Yaoundé and Douala. It was founded by Guia Emmanuel (Founder & Chairman-CEO), Che Princewill (CEO) and Christian Nanga (CTO).",
      'actions' => ['link:/#team|team'], 'next' => ['services', 'works'],
    ],
    'location' => [
      'kw' => ['ou etes', 'adresse', 'localisation', 'situe', 'ville', 'douala', 'yaounde', 'bureau', 'region', 'where', 'address', 'located', 'office'],
      'fr' => "Nous sommes basés à Yaoundé et Douala et intervenons dans tout le Cameroun. Pour une visite ou une intervention sur site, contactez l'équipe sur WhatsApp.",
      'en' => "We are based in Yaoundé and Douala and work across Cameroon. For a visit or on-site work, contact the team on WhatsApp.",
      'actions' => ['whatsapp', 'call'], 'next' => ['hours', 'services'],
    ],
    'hours' => [
      'kw' => ['horaire', 'heure', 'ouvert', 'ferme', 'disponible', 'weekend', 'samedi', 'hours', 'open'],
      'fr' => "L'équipe est disponible du lundi au vendredi, de 8 h à 18 h. En dehors de ces horaires, laissez un message WhatsApp ou une demande de devis : nous répondons sous 48 h ouvrées.",
      'en' => "The team is available Monday to Friday, 8am to 6pm. Outside these hours, leave a WhatsApp message or a quote request: we reply within 48 business hours.",
      'actions' => ['whatsapp'], 'next' => ['services', 'price'],
    ],
    'payment' => [
      'kw' => ['mobile money', 'orange money', 'momo', 'mtn', 'paiement', 'payer', 'virement', 'acompte', 'payment'],
      'fr' => "Nos solutions numériques intègrent le paiement Orange Money et MTN Mobile Money. Les modalités de paiement de votre projet (acompte, échéances) sont précisées dans le devis.",
      'en' => "Our digital solutions support Orange Money and MTN Mobile Money payments. Payment terms for your project (deposit, instalments) are set out in the quote.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['price'],
    ],
    'support' => [
      'kw' => ['maintenance', 'support', 'sav', 'hebergement', 'panne', 'bug', 'assistance', 'garantie', 'hosting', 'warranty'],
      'fr' => "Hébergement, maintenance et formation de vos équipes sont inclus dans nos services numériques. Pour les installations énergétiques et robotiques, nous assurons le suivi et la maintenance sur site. Une panne ? Écrivez-nous directement sur WhatsApp.",
      'en' => "Hosting, maintenance and team training are included in our digital services. For energy and robotics installations, we provide monitoring and on-site maintenance. An issue? Message us directly on WhatsApp.",
      'actions' => ['whatsapp', 'call'], 'next' => ['services'],
    ],
    'individual' => [
      'kw' => ['particulier', 'maison', 'domicile', 'villa', 'appartement', 'camera', 'videosurveillance', 'alarme', 'domotique', 'home', 'house'],
      'fr' => "Pour les particuliers : kits solaires et stockage domestique contre les coupures, vidéosurveillance et alarmes intelligentes, domotique et pilotage à distance. Nous dimensionnons l'installation selon votre consommation.",
      'en' => "For homes: solar kits and battery storage against outages, smart CCTV and alarms, home automation and remote control. We size the system to your consumption.",
      'actions' => ['quote', 'whatsapp'], 'next' => ['energy', 'price'],
    ],
    'jobs' => [
      'kw' => ['stage', 'emploi', 'recrut', 'job', 'cv', 'candidature', 'travailler chez', 'internship', 'career', 'hiring'],
      'fr' => "Merci de votre intérêt pour ERAICO ! Envoyez votre CV et une courte présentation à contact@eraico.cm en précisant le poste ou le stage souhaité.",
      'en' => "Thank you for your interest in ERAICO! Send your CV and a short introduction to contact@eraico.cm, stating the role or internship you are looking for.",
      'actions' => ['link:mailto:contact@eraico.cm|email'], 'next' => ['about'],
    ],
    'greet' => [
      'kw' => ['bonjour', 'bonsoir', 'salut', 'coucou', 'hello', 'hi', 'hey', 'good morning', 'yo'],
      'fr' => "Bonjour et bienvenue chez ERAICO ! Je peux vous renseigner sur nos solutions en énergie, robotique, intelligence artificielle et nos services numériques. Que recherchez-vous ?",
      'en' => "Hello and welcome to ERAICO! I can tell you about our energy, robotics and AI solutions and our digital services. What are you looking for?",
      'actions' => [], 'next' => ['services', 'price', 'human'],
    ],
    'thanks' => [
      'kw' => ['merci', 'thanks', 'thank you', 'super', 'parfait', 'genial', 'great', 'ok merci'],
      'fr' => "Avec plaisir ! Souhaitez-vous poursuivre avec notre équipe sur WhatsApp ou recevoir un devis gratuit ?",
      'en' => "My pleasure! Would you like to continue with our team on WhatsApp or get a free quote?",
      'actions' => ['whatsapp', 'quote'], 'next' => [],
    ],
  ];
}

/** Libellés des suggestions rapides. */
function chat_chip(string $id, string $lang): string {
  $c = [
    'services' => ['Vos services', 'Your services'], 'price' => ['Combien ça coûte ?', 'How much does it cost?'], 'human' => ["Parler à l'équipe", 'Talk to the team'],
    'energy' => ['Énergie solaire', 'Solar energy'], 'robotics' => ['Robotique', 'Robotics'], 'ai' => ['Intelligence artificielle', 'Artificial intelligence'],
    'web' => ['Site web', 'Website'], 'mobile' => ['Application mobile', 'Mobile app'], 'software' => ['Logiciel de gestion', 'Management software'],
    'automation' => ['Automatisation', 'Automation'], 'delay' => ['Quels délais ?', 'Lead times?'], 'works' => ['Vos réalisations', 'Your work'],
    'about' => ['Qui êtes-vous ?', 'Who are you?'], 'hours' => ['Horaires', 'Opening hours'], 'individual' => ['Pour ma maison', 'For my home'],
  ];
  return $c[$id][$lang === 'en' ? 1 : 0] ?? $id;
}
