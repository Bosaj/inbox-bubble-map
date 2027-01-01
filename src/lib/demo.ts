import type { Lang } from '../i18n'
import type { MessageMeta } from './headers'

type Row = Record<Lang, string>
const row = (en: string, fr: string, ar: string): Row => ({ en, fr, ar })

interface DemoSender {
  name: string
  email: string
  tab?: string
  /** days since this sender last wrote, so the demo shows the whole recency range */
  quiet: number
  subjects: Row[]
}

// Made-up senders only: the demo must never look like anyone's real inbox, and no address here can belong to a person.
const BULK: DemoSender[] = [
  { name: 'Souk Deals', email: 'news@mail.soukdeals.example', tab: 'promotions', quiet: 0, subjects: [
    row('Weekend sale: up to 60% off trainers', 'Soldes du week-end : jusqu’à -60 % sur les baskets', 'تخفيضات نهاية الأسبوع: حتى 60% على الأحذية الرياضية'),
    row('The headphones in your cart are 120 DH cheaper', 'Le casque dans votre panier a baissé de 120 DH', 'السماعات التي في سلتك أرخص بـ120 درهمًا'),
    row('Free delivery ends tonight', 'Livraison gratuite jusqu’à ce soir', 'التوصيل المجاني ينتهي الليلة'),
    row('Your order no. 48213 has shipped', 'Votre commande n° 48213 est expédiée', 'تم شحن طلبك رقم 48213'),
    row('The coffee machine you liked is back in stock', 'La machine à café que vous aimiez est de retour', 'عادت آلة القهوة التي أعجبتك إلى المخزون'),
  ] },
  { name: 'Atlas Airways', email: 'offers@atlasairways.example', tab: 'promotions', quiet: 0, subjects: [
    row('Casablanca to Istanbul from 1,890 DH', 'Casablanca – Istanbul dès 1 890 DH', 'الدار البيضاء إلى إسطنبول ابتداءً من 1890 درهمًا'),
    row('Check-in is open for your flight to Paris', 'Enregistrement ouvert pour votre vol vers Paris', 'رحلتك إلى باريس: التسجيل مفتوح'),
    row('Summer fares: book your flight before Sunday', 'Tarifs d’été : réservez votre vol avant dimanche', 'أسعار الصيف: احجز رحلتك قبل الأحد'),
    row('Your boarding pass is ready', 'Votre carte d’embarquement est prête', 'بطاقة الصعود جاهزة'),
  ] },
  { name: 'PixelPost Weekly', email: 'digest@pixelpost.example', tab: 'updates', quiet: 1, subjects: [
    row('Five free tools for quick product photos', 'Cinq outils gratuits pour de belles photos de produits', 'خمس أدوات مجانية لصور منتجات سريعة'),
    row('How one photographer plans a week of posts', 'Comment une photographe prépare une semaine de publications', 'كيف تخطط مصوّرة لأسبوع من المنشورات'),
    row('The best reader photos of the week', 'Les meilleures photos des lecteurs cette semaine', 'أجمل صور القراء هذا الأسبوع'),
  ] },
  { name: 'CodeCraft Digest', email: 'hello@codecraft.example', tab: 'updates', quiet: 2, subjects: [
    row('A gentle guide to database indexes', 'Comprendre les index de base de données', 'دليل مبسّط لفهارس قواعد البيانات'),
    row('Weekly challenge: read a calendar file', 'Défi de la semaine : lire un fichier calendrier', 'تحدي الأسبوع: قراءة ملف تقويم'),
    row('Reader question: when is a test useful?', 'Question d’un lecteur : quand un test est-il utile ?', 'سؤال قارئ: متى يكون الاختبار مفيدًا؟'),
  ] },
  { name: 'Medina Fashion', email: 'newsletter@medinafashion.example', tab: 'promotions', quiet: 4, subjects: [
    row('New arrivals: linen for warm days', 'Nouvelle collection : le lin pour les beaux jours', 'وصل حديثًا: كتان للأيام الدافئة'),
    row('30% off your second item', 'Soldes : -30 % sur votre deuxième article', 'خصم 30% على القطعة الثانية'),
    row('Last days of the winter sale', 'Derniers jours des soldes d’hiver', 'آخر أيام تخفيضات الشتاء'),
  ] },
  { name: 'Sahara Streaming', email: 'picks@sahara-stream.example', tab: 'promotions', quiet: 9, subjects: [
    row('Three series to start tonight', 'Trois séries à commencer ce soir', 'ثلاثة مسلسلات تبدأها الليلة'),
    row('Episode 6 of “The Long Road” is here', 'L’épisode 6 de « La longue route » est arrivé', 'الحلقة 6 من «الطريق الطويل» متاحة الآن'),
    row('Documentaries for a quiet Sunday', 'Des documentaires pour un dimanche tranquille', 'وثائقيات ليوم أحد هادئ'),
  ] },
  { name: 'Daily Dev Brief', email: 'brief@dailydev.example', tab: 'updates', quiet: 0, subjects: [
    row('Today: faster builds, smaller images, better logs', 'Aujourd’hui : builds plus rapides, images plus légères', 'اليوم: بناء أسرع وصور أخف وسجلات أوضح'),
    row('Ten-minute read: how caching works', 'Dix minutes de lecture : comment marche le cache', 'قراءة في عشر دقائق: كيف يعمل التخزين المؤقت'),
    row('Monday brief: six links worth opening', 'Le point du lundi : six liens à ouvrir', 'موجز الاثنين: ستة روابط تستحق القراءة'),
  ] },
  { name: 'Argan Beauty', email: 'club@arganbeauty.example', tab: 'promotions', quiet: 21, subjects: [
    row('Members: 20% off argan oil', 'Code promo membres : -20 % sur l’huile d’argan', 'خصم 20% على زيت الأركان للأعضاء'),
    row('Your order is on its way', 'Votre commande est en route', 'طلبك في الطريق'),
    row('An evening routine in three steps', 'Une routine du soir en trois étapes', 'روتين مسائي في ثلاث خطوات'),
  ] },
  { name: 'Kasbah Books', email: 'stories@kasbahbooks.example', tab: 'promotions', quiet: 40, subjects: [
    row('Eight novels under 80 DH', 'Huit romans à moins de 80 DH', 'ثماني روايات بأقل من 80 درهمًا'),
    row('Your order is ready to collect', 'Votre commande est prête à être retirée', 'طلبك جاهز للاستلام'),
    row('Meet the author on Thursday at 6 pm', 'Rencontre avec l’autrice jeudi à 18 h', 'لقاء مع الكاتبة يوم الخميس على الساعة 18:00'),
  ] },
  { name: 'Startup Radar', email: 'radar@startupradar.example', tab: 'updates', quiet: 3, subjects: [
    row('Five young companies to watch this month', 'Cinq jeunes entreprises à suivre ce mois-ci', 'خمس شركات ناشئة تستحق المتابعة هذا الشهر'),
    row('How to write a one-page pitch', 'Écrire un pitch d’une page', 'كيف تكتب عرضًا في صفحة واحدة'),
    row('Events this week in Casablanca and Rabat', 'Les événements de la semaine à Casablanca et Rabat', 'فعاليات هذا الأسبوع في الدار البيضاء والرباط'),
  ] },
  { name: 'Mint Grocery', email: 'save@mintgrocery.example', tab: 'promotions', quiet: 75, subjects: [
    row('Delivery confirmed: Saturday at 10 am', 'Livraison confirmée : samedi à 10 h', 'تأكيد التوصيل: السبت على الساعة 10:00'),
    row('This week: strawberries at 12 DH', 'Cette semaine : les fraises à 12 DH', 'هذا الأسبوع: الفراولة بـ12 درهمًا'),
    row('Your order was delivered', 'Votre commande a été livrée', 'تم توصيل طلبك'),
  ] },
  { name: 'Open Source Forum', email: 'forum@osf.example', tab: 'forums', quiet: 130, subjects: [
    row('[osf] Re: build fails on Windows', '[osf] Re : la compilation échoue sous Windows', '[osf] رد: فشل البناء على Windows'),
    row('[osf] Release candidate 2 is out', '[osf] La version candidate 2 est disponible', '[osf] صدرت النسخة المرشحة 2'),
  ] },
  { name: 'Weekend Trips', email: 'go@weekendtrips.example', tab: 'promotions', quiet: 12, subjects: [
    row('Hotels in Chefchaouen from 320 DH', 'Hôtels à Chefchaouen dès 320 DH', 'الفنادق في شفشاون ابتداءً من 320 درهمًا'),
    row('Two days in Essaouira: a simple plan', 'Deux jours à Essaouira : un plan simple', 'يومان في الصويرة: خطة بسيطة'),
    row('Your stay in Ifrane: what to pack', 'Votre séjour à Ifrane : quoi emporter', 'إقامتك في إفران: ماذا تأخذ معك'),
  ] },
  { name: 'Design Notes', email: 'notes@designnotes.example', tab: 'updates', quiet: 220, subjects: [
    row('Why small text fails on phones', 'Pourquoi le petit texte échoue sur téléphone', 'لماذا يفشل النص الصغير على الهاتف'),
    row('A checklist before you publish', 'Une liste de contrôle avant de publier', 'قائمة مراجعة قبل النشر'),
  ] },
  { name: 'Gadget Hub', email: 'deals@gadgethub.example', tab: 'promotions', quiet: 6, subjects: [
    row('Today only: 25% off power banks', 'Aujourd’hui : code promo -25 % sur les batteries', 'اليوم فقط: خصم 25% على البطاريات المحمولة'),
    row('Your old phone is worth up to 1,500 DH', 'Votre ancien téléphone vaut jusqu’à 1 500 DH', 'هاتفك القديم يساوي حتى 1500 درهم'),
  ] },
]

const AUTOMATED: DemoSender[] = [
  { name: 'Medina Bank', email: 'no-reply@alerts.medinabank.example', tab: 'updates', quiet: 0, subjects: [
    row('Card payment: 249.00 DH at Mint Grocery', 'Paiement par carte : 249,00 DH chez Mint Grocery', 'دفع بالبطاقة: 249.00 درهمًا لدى Mint Grocery'),
    row('Your monthly statement is ready', 'Votre relevé mensuel est disponible', 'كشف حسابك الشهري جاهز'),
    row('Your verification code is 482913', 'Votre code de vérification : 482913', 'رمز التحقق الخاص بك: 482913'),
    row('Bank transfer received: 1,200.00 DH', 'Virement reçu : 1 200,00 DH', 'تحويل بنكي وارد: 1200.00 درهم'),
  ] },
  { name: 'ParcelGo', email: 'notifications@parcelgo.example', tab: 'updates', quiet: 1, subjects: [
    row('Your parcel arrives today between 2 and 4 pm', 'Votre colis arrive aujourd’hui entre 14 h et 16 h', 'طردك يصل اليوم بين 14:00 و16:00'),
    row('Parcel delivered to your neighbour', 'Colis livré chez votre voisin', 'طردك سُلّم إلى جارك'),
    row('We missed you: choose a new delivery day', 'Absent ? Choisissez un nouveau jour de livraison', 'لم نجدك: اختر يومًا جديدًا للتوصيل'),
  ] },
  { name: 'CloudBox', email: 'noreply@cloudbox.example', tab: 'updates', quiet: 0, subjects: [
    row('New sign-in to your account from Windows', 'Nouvelle connexion à votre compte depuis Windows', 'تسجيل دخول جديد إلى حسابك من Windows'),
    row('Your storage is 80% full', 'Votre espace est plein à 80 %', 'امتلأت مساحتك بنسبة 80%'),
    row('Salma shared “Trip photos” with you', 'Salma a partagé « Photos du voyage » avec vous', 'شاركت سلمى «صور الرحلة» معك'),
  ] },
  { name: 'Rihla Ride', email: 'receipts@rihlaride.example', tab: 'updates', quiet: 14, subjects: [
    row('Receipt for your trip: 38 DH', 'Reçu de votre course : 38 DH', 'إيصال رحلتك: 38 درهمًا'),
    row('Your ride on Tuesday at 8:15 am', 'Votre course de mardi à 8 h 15', 'رحلتك يوم الثلاثاء على الساعة 8:15'),
  ] },
  { name: 'GitForge', email: 'notifications@gitforge.example', tab: 'updates', quiet: 0, subjects: [
    row('Pull request 214 needs your review', 'Pull request 214 : votre avis est attendu', 'Pull request رقم 214 بانتظار مراجعتك'),
    row('Build failed on main', 'Build failed sur main', 'Build failed على main'),
    row('Security alert: new access token created', 'Alerte de sécurité : nouveau jeton d’accès créé', 'تنبيه أمني: إنشاء رمز وصول جديد'),
  ] },
  { name: 'Calendar', email: 'calendar-notification@calendar.example', tab: 'updates', quiet: 2, subjects: [
    row('Meeting in 30 minutes: project review', 'Réunion dans 30 minutes : revue de projet', 'اجتماع بعد 30 دقيقة: مراجعة المشروع'),
    row('Invitation: dentist, Thursday at 4:30 pm', 'Invitation : dentiste, jeudi à 16 h 30', 'دعوة: طبيب الأسنان، الخميس على الساعة 16:30'),
  ] },
  { name: 'Social Circle', email: 'notify@socialcircle.example', tab: 'social', quiet: 35, subjects: [
    row('Karim mentioned you in a comment', 'Karim vous a mentionné dans un commentaire', 'أشار إليك كريم في تعليق'),
    row('You have 3 new connections', 'Vous avez 3 nouvelles relations', 'لديك 3 جهات اتصال جديدة'),
  ] },
  { name: 'Nour Telecom', email: 'billing@nourtelecom.example', tab: 'updates', quiet: 18, subjects: [
    row('Your bill is ready: 199 DH', 'Votre facture est disponible : 199 DH', 'فاتورتك جاهزة: 199 درهمًا'),
    row('You have used 80% of your data', 'Vous avez utilisé 80 % de vos données', 'استهلكت 80% من بياناتك'),
    row('Payment received, thank you', 'Paiement reçu, merci', 'تم استلام الدفع، شكرًا'),
  ] },
]

// postbox.example plays the part of a personal mail provider (see headers.ts)
const PEOPLE: DemoSender[] = [
  { name: 'Yassine B.', email: 'yassine@postbox.example', quiet: 0, subjects: [
    row('Football on Saturday?', 'Foot samedi ?', 'كرة القدم يوم السبت؟'),
    row('Photos from the trip', 'Photos du voyage', 'صور الرحلة'),
    row('Re: who brings the tent?', 'Re : qui apporte la tente ?', 'رد: من يحضر الخيمة؟'),
  ] },
  { name: 'Salma El Idrissi', email: 'salma@postbox.example', quiet: 3, subjects: [
    row('Mum’s birthday: ideas?', 'L’anniversaire de maman : des idées ?', 'عيد ميلاد أمي: هل من أفكار؟'),
    row('Re: recipe for the almond cake', 'Re : la recette du gâteau aux amandes', 'رد: وصفة كعكة اللوز'),
    row('Train times for Sunday', 'Horaires des trains pour dimanche', 'مواعيد القطار ليوم الأحد'),
  ] },
  { name: 'Prof. Amrani', email: 'amrani@univ.example', quiet: 26, subjects: [
    row('Comments on your draft, chapter 2', 'Remarques sur votre brouillon, chapitre 2', 'ملاحظات على مسودتك، الفصل 2'),
    row('Office hours moved to Wednesday', 'Permanence déplacée à mercredi', 'ساعات المكتب تنتقل إلى الأربعاء'),
  ] },
  { name: 'Karim', email: 'karim@postbox.example', quiet: 60, subjects: [
    row('Coffee this week?', 'Un café cette semaine ?', 'قهوة هذا الأسبوع؟'),
    row('Re: logo, version 3', 'Re : logo, version 3', 'رد: الشعار، النسخة 3'),
  ] },
  { name: 'Hiking Club Oujda', email: 'hiking@postbox.example', quiet: 9, subjects: [
    row('Sunday hike: meet at 7:30', 'Randonnée de dimanche : rendez-vous à 7 h 30', 'نزهة الأحد: اللقاء على الساعة 7:30'),
    row('New route: Zegzel valley', 'Nouvel itinéraire : la vallée de Zegzel', 'مسار جديد: وادي زكزل'),
  ] },
  { name: 'Nadia (HR)', email: 'nadia@company.example', quiet: 150, subjects: [
    row('Your holiday request is approved', 'Votre demande de congé est acceptée', 'تمت الموافقة على طلب عطلتك'),
    row('Contract to sign by Friday', 'Contrat à signer avant vendredi', 'عقد للتوقيع قبل يوم الجمعة'),
  ] },
]

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Dated back from now, so the demo always looks like a mailbox in use. */
export function demoMessages(now = Date.now(), lang: Lang = 'en'): MessageMeta[] {
  const r = rng(42)
  const out: MessageMeta[] = []
  const day = 86_400_000
  const add = (s: DemoSender, n: number, opts: { unsub?: boolean; unreadP: number; spanDays: number }) => {
    const host = s.email.split('@')[1]
    const mails = Array.from({ length: n }, () => ({
      date: now - s.quiet * day - Math.floor(r() ** 1.6 * opts.spanDays * day),
      labels: [s.tab ? `category ${s.tab}` : 'category personal', r() < opts.unreadP ? 'unread' : 'opened', 'inbox'],
    })).sort((a, b) => b.date - a.date)
    // subjects take turns from the newest mail on, so two neighbours are never the same
    mails.forEach((m, i) =>
      out.push({
        fromName: s.name,
        fromEmail: s.email,
        date: m.date,
        subject: s.subjects[i % s.subjects.length]![lang],
        unsubHttp: opts.unsub ? `https://${host}/unsubscribe?u=demo` : undefined,
        unsubMailto: opts.unsub ? `mailto:unsubscribe@${host}` : undefined,
        oneClick: Boolean(opts.unsub),
        listId: opts.unsub ? `<list.${host}>` : undefined,
        bulk: Boolean(opts.unsub),
        labels: m.labels,
      }),
    )
  }
  BULK.forEach((s, i) => add(s, Math.round(260 / (i + 1.4) + r() * 25), { unsub: true, unreadP: 0.55 + r() * 0.4, spanDays: 360 }))
  AUTOMATED.forEach((s, i) => add(s, Math.round(110 / (i + 1.2) + r() * 12), { unreadP: 0.25 + r() * 0.4, spanDays: 300 }))
  PEOPLE.forEach((s, i) => add(s, Math.round(48 / (i + 1) + r() * 6), { unreadP: 0.05, spanDays: 200 }))
  return out
}

/** The demo as the app opens it: each message has an id, so actions and translation can find it. */
export const demoInbox = (lang: Lang, now?: number): MessageMeta[] => demoMessages(now, lang).map((m, i) => ({ ...m, id: `demo-${i}` }))

/** The same demo messages with their subjects in another language. */
export function translateDemo(messages: MessageMeta[], lang: Lang): MessageMeta[] {
  const subject = new Map(demoInbox(lang).map((m) => [m.id, m.subject]))
  return messages.map((m) => ({ ...m, subject: subject.get(m.id) ?? m.subject }))
}
