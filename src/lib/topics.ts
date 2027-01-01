import { domainOf, isPersonalMail, rootDomain, type MessageMeta } from './headers'

/**
 * What a message is about, next to its type (newsletter, automated, person).
 * Worked out on the device from the sender's domain and the subject only, in English, French and Arabic.
 * It is a guess, so it filters the map but never decides what is deleted.
 */
export type Topic = 'shopping' | 'finance' | 'travel' | 'work' | 'social' | 'security'
export const TOPICS: Topic[] = ['shopping', 'finance', 'travel', 'work', 'social', 'security']

const names = (s: string) => new Set(s.split(' '))
/** First part of the sender's domain: "jumia" stands for jumia.ma, jumia.com.eg … */
const BRANDS: [Topic, Set<string>][] = [
  ['shopping', names('amazon ebay aliexpress alibaba jumia avito marjane carrefour ikea zara shein temu etsy noon cdiscount fnac decathlon leboncoin vinted zalando asos hm nike adidas sephora glovo ubereats deliveroo justeat talabat dhl ups fedex laposte colissimo chronopost aramex amana electroplanet')],
  ['finance', names('paypal stripe wise revolut payoneer visa mastercard westernunion moneygram cashplus wafacash attijariwafabank attijariwafa bankofafrica bmcebank cihbank cih banquepopulaire gbp creditdumaroc sgmaroc bmci bnpparibas boursorama creditagricole labanquepostale ing n26 hsbc barclays chase lydec redal onee')],
  ['travel', names('booking airbnb expedia tripadvisor agoda hotels kayak skyscanner royalairmaroc airarabia ryanair easyjet transavia airfrance klm lufthansa emirates qatarairways turkishairlines oncf sncf supratours ctm trainline flixbus blablacar uber careem indrive')],
  ['work', names('github gitlab bitbucket atlassian slack notion trello asana zoom calendly figma miro indeed rekrute glassdoor welcometothejungle coursera udemy edx openclassrooms')],
  ['social', names('facebook facebookmail instagram twitter x tiktok snapchat linkedin pinterest reddit redditmail discord discordapp whatsapp telegram youtube twitch meetup quora medium threads')],
]

// \b only knows ASCII letters, so words are bounded by \p{L}: "relevé" ends in one too.
// Security comes first: a code from a bank is a security message, not a bill.
const SUBJECTS: [Topic, RegExp][] = [
  ['security', /verification code|security (alert|code|notice)|sign[- ]?in (attempt|alert|code)|log[- ]?in (attempt|alert|code)|new (sign[- ]?in|log[- ]?in|device)|(reset|change) your password|password (reset|changed|was)|one[- ]time (code|password)|(?<!\p{L})(otp|2fa)(?!\p{L})|(two|2)[- ](factor|step)|unusual activity|code de (vérification|sécurité|connexion)|alerte de sécurité|nouvelle connexion|nouvel appareil|mot de passe (oublié|modifié|réinitialisé)|(réinitialis|modifi)\S* (de )?(votre|le) mot de passe|activité inhabituelle|en deux étapes|رمز (التحقق|الأمان|الدخول)|تنبيه أمني|تسجيل دخول جديد|جهاز جديد|كلمة (المرور|السر)|نشاط غير معتاد|بخطوتين/iu],
  ['travel', /(?<!\p{L})(flights?|boarding|itinerary|check-?in|hotels?|your (trip|ride|stay)|e-?ticket)(?!\p{L})|(?<!\p{L})(vols?|embarquement|itinéraire|enregistrement|hôtels?|séjour|votre (voyage|trajet|course|billet))(?!\p{L})|رحلت|رحلة (ال)?طيران|بطاقة الصعود|الفندق|الفنادق|تذكرت|إقامتك/iu],
  ['finance', /(?<!\p{L})(invoice|statement|payment|bank transfer|card (payment|purchase)|receipt|refund|tax|salary|your bill|bill is)(?!\p{L})|(?<!\p{L})(facture|relevé|paiement|virement|prélèvement|reçu|remboursement|impôts?|salaire|échéance)(?!\p{L})|فاتورت|فاتورة|كشف حساب|دفعة|الدفع|دفع بالبطاقة|تحويل (بنكي|مالي)|إيصال|استرداد|ضريب|راتب/iu],
  ['shopping', /(?<!\p{L})(your order|order (#|no|confirm|shipped|delivered)|parcel|package|shipped|out for delivery|deliver(y|ed)|sale|\d+ ?% off|discount|coupon|new arrivals?|back in stock|cart)(?!\p{L})|(?<!\p{L})(commande|colis|livraison|livré|expédié|soldes|vente flash|promo(tion)?s?|réduction|code promo|nouvelle collection|panier)(?!\p{L})|طلبك|طلبيت|شحن|توصيل|طردك|تخفيض|خصم|وصل حديثًا|سل[ةت]/iu],
  ['social', /(?<!\p{L})(mentioned you|new (connections?|followers?)|friend request|commented on|liked your|invited you to connect)(?!\p{L})|vous a (mentionné|identifié)|nouvelles? relations?|nouveaux? abonnés?|demande d[’']ami|a commenté|أشار إليك|طلب صداقة|متابع(ون|ين|ًا)|جهات اتصال جديدة|علّق على/iu],
  ['work', /(?<!\p{L})(meeting|interview|job (offer|alert)|pull request|build failed|timesheet|minutes of|deadline|agenda)(?!\p{L})|(?<!\p{L})(réunion|entretien|offre d[’']emploi|ordre du jour|compte rendu|candidature)(?!\p{L})|اجتماع|مقابلة|عرض عمل|وظيفة|جدول الأعمال/iu],
]

export function topicOf(m: Pick<MessageMeta, 'fromEmail' | 'subject' | 'labels'>, person: boolean): Topic | null {
  if (SUBJECTS[0]![1].test(m.subject)) return 'security'
  const root = rootDomain(domainOf(m.fromEmail))
  const personal = isPersonalMail(root)
  if (!personal) {
    const name = root.split('.')[0]!
    for (const [topic, set] of BRANDS) if (set.has(name)) return topic
  }
  // friends write about flights and orders too: their mail stays out of the topics
  if (person) return personal ? null : 'work'
  for (const [topic, re] of SUBJECTS) if (re.test(m.subject)) return topic
  return m.labels.some((l) => l === 'category social' || l === 'category_social') ? 'social' : null
}

/** A sender can have several topics; a few stray subjects are not enough, except for security codes. */
export function topicsOf(counts: Partial<Record<Topic, number>>, total: number): Topic[] {
  return TOPICS.filter((t) => (counts[t] ?? 0) > 0 && counts[t]! / total >= (t === 'security' ? 0.05 : 0.2)).sort((a, b) => counts[b]! - counts[a]!)
}
