import type { Lang } from '../i18n'

export interface Step {
  /** anchor without the language: #en-map */
  id: string
  title: string
  text: string
  points: string[]
  /** file in public/guide, without the language */
  picture?: string
  alt?: string
  note?: string
  wide?: boolean
}

interface GuideText {
  title: string
  intro: string
  video: { title: string; text: string }
  stepsTitle: string
  waysTitle: string
  steps: Step[]
  ways: Step[]
  endTitle: string
  endText: string
}

/** **bold** and [text](address) are the only marks; see rich() in Guide.tsx. */
export const GUIDE: Record<Lang, GuideText> = {
  en: {
    title: 'How to use',
    intro: 'Five short steps, from opening your mail to a clean inbox. You can try all of them in the demo inbox, without signing in.',
    video: { title: 'Watch the tutorial', text: 'Every part of the app, in 18 short chapters. Pick one to start there.' },
    stepsTitle: 'Five steps',
    waysTitle: 'Help with opening your mail',
    steps: [
      {
        id: 'open',
        title: 'Open your mail',
        text: 'Choose how to open your mail on the start page.',
        points: ['**Just looking?** Open the demo inbox.', '**Outlook, Hotmail or Live:** sign in with Microsoft.', '**Gmail or another provider:** use an app password, or open a mail export.'],
        note: '“Sign in with Google” only works for invited testers for now. Everything else is open to everyone.',
        picture: 'start',
        alt: 'The start page, with the ways to open a mailbox',
      },
      {
        id: 'map',
        title: 'Read the map',
        text: 'Each bubble is a sender.',
        points: ['**Big bubble:** a lot of mail. **Close to “You”:** wrote recently.', '**Orange** is newsletters, **blue** is automated mail, **green** is people.', 'Scroll to zoom and drag to move.', 'Pick a topic, such as Shopping, Finance or Travel, to see only the senders who write about it.'],
        picture: 'map',
        alt: 'The bubble map with one bubble per sender',
      },
      {
        id: 'sender',
        title: 'Open a sender',
        text: 'Click a bubble to see its messages.',
        points: ['Click a message to read it.', 'Unsubscribe in one click, when the sender allows it.', 'Mark as read, archive, or move to trash.'],
        picture: 'sender',
        alt: 'A sender’s panel with its messages and buttons',
      },
      {
        id: 'cleanup',
        title: 'Clean up several senders',
        text: 'Deal with many senders at once.',
        points: ['Click **+** next to a sender in “Top cleanup picks”.', 'Open “Cleanup list”.', 'Choose what to do. The app asks before it changes anything.'],
        note: 'You can recover mail from the trash until your provider empties it.',
        picture: 'cleanup',
        alt: 'The cleanup list with chosen senders',
      },
      {
        id: 'leave',
        title: 'Leave',
        text: 'Log out when you are done.',
        points: ['Open the account menu and choose **Log out**.', 'The map is erased from this device and the app is signed out.', 'If you used an app password, delete it at your provider too.'],
        picture: 'leave',
        alt: 'The account menu with “Log out”',
      },
    ],
    ways: [
      {
        id: 'app-password',
        title: 'Gmail with an app password',
        text: 'A special password that Google makes for one app.',
        points: ['Turn on [2-Step Verification](https://myaccount.google.com/security) in your Google account.', 'Open [App passwords](https://myaccount.google.com/apppasswords), type “Bubble Map” and click Create.', 'Copy the 16 letters. In the app, choose “Gmail with app password” and paste them with your address.'],
        note: 'An app password opens your whole mailbox. The app keeps it in the open tab only and never stores it. Never type your normal Google password. Some work and school accounts do not offer app passwords.',
      },
      {
        id: 'takeout',
        title: 'A mail file from Google Takeout',
        text: 'Google’s tool to download a copy of your mail.',
        points: ['Open [Google Takeout](https://takeout.google.com/) and click “Deselect all”.', 'Tick only “Mail”, then “Next step” and “Create export”.', 'Google sends you a link. Download the zip file and unzip it.', 'In the app, open the **.mbox** file.'],
        note: 'The file is read on your device. This map is for looking only: to archive or delete, connect the mailbox.',
      },
      {
        id: 'work',
        title: 'Outlook at work or school',
        text: 'Your organisation may ask an administrator to approve the app first. Personal Outlook, Hotmail and Live accounts do not need this.',
        points: [],
        wide: true,
      },
    ],
    endTitle: 'Ready to see your inbox?',
    endText: 'Start with the made-up inbox, or open your own mail.',
  },
  fr: {
    title: 'Mode d’emploi',
    intro: 'Cinq étapes courtes, de l’ouverture de votre courrier à une boîte propre. Vous pouvez toutes les essayer dans la boîte de démonstration, sans vous connecter.',
    video: { title: 'Regardez le tutoriel', text: 'Toute l’application, en 18 courts chapitres. Choisissez-en un pour commencer là.' },
    stepsTitle: 'Cinq étapes',
    waysTitle: 'Aide pour ouvrir votre courrier',
    steps: [
      {
        id: 'open',
        title: 'Ouvrez votre courrier',
        text: 'Choisissez comment ouvrir votre courrier sur la page d’accueil.',
        points: ['**Juste pour voir ?** Ouvrez la boîte de démonstration.', '**Outlook, Hotmail ou Live :** connectez-vous avec Microsoft.', '**Gmail ou un autre fournisseur :** utilisez un mot de passe d’application, ou ouvrez un export.'],
        note: '« Se connecter avec Google » est réservé aux testeurs invités pour l’instant. Tout le reste est ouvert à tous.',
        picture: 'start',
        alt: 'La page d’accueil, avec les façons d’ouvrir une boîte',
      },
      {
        id: 'map',
        title: 'Lisez la carte',
        text: 'Chaque bulle est un expéditeur.',
        points: ['**Grosse bulle :** beaucoup de courrier. **Proche de « Vous » :** a écrit récemment.', '**Orange** pour les newsletters, **bleu** pour les messages automatiques, **vert** pour les personnes.', 'Faites défiler pour zoomer et glissez pour vous déplacer.', 'Choisissez un sujet, comme Achats, Finances ou Voyages, pour ne voir que les expéditeurs concernés.'],
        picture: 'map',
        alt: 'La carte à bulles, une bulle par expéditeur',
      },
      {
        id: 'sender',
        title: 'Ouvrez un expéditeur',
        text: 'Cliquez sur une bulle pour voir ses messages.',
        points: ['Cliquez sur un message pour le lire.', 'Désabonnez-vous en un clic, si l’expéditeur le permet.', 'Marquez comme lu, archivez ou mettez à la corbeille.'],
        picture: 'sender',
        alt: 'Le panneau d’un expéditeur, avec ses messages et les boutons',
      },
      {
        id: 'cleanup',
        title: 'Triez plusieurs expéditeurs',
        text: 'Traitez beaucoup d’expéditeurs d’un coup.',
        points: ['Cliquez sur **+** à côté d’un expéditeur conseillé.', 'Ouvrez la liste de nettoyage.', 'Choisissez quoi faire. L’application demande toujours avant de changer quelque chose.'],
        note: 'Le courrier mis à la corbeille reste récupérable jusqu’à ce que votre fournisseur la vide.',
        picture: 'cleanup',
        alt: 'La liste de nettoyage avec les expéditeurs choisis',
      },
      {
        id: 'leave',
        title: 'Quittez',
        text: 'Déconnectez-vous quand vous avez fini.',
        points: ['Ouvrez le menu du compte et choisissez **Se déconnecter**.', 'La carte est effacée de cet appareil et l’application est déconnectée.', 'Si vous avez utilisé un mot de passe d’application, supprimez-le aussi chez votre fournisseur.'],
        picture: 'leave',
        alt: 'Le menu du compte avec « Se déconnecter »',
      },
    ],
    ways: [
      {
        id: 'app-password',
        title: 'Gmail avec un mot de passe d’application',
        text: 'Un mot de passe spécial que Google crée pour une seule application.',
        points: ['Activez la [validation en deux étapes](https://myaccount.google.com/security) dans votre compte Google.', 'Ouvrez [Mots de passe des applications](https://myaccount.google.com/apppasswords), saisissez « Bubble Map » et cliquez sur Créer.', 'Copiez les 16 lettres. Dans l’application, choisissez « Gmail avec mot de passe d’application » et collez-les avec votre adresse.'],
        note: 'Un mot de passe d’application ouvre toute votre boîte. L’application le garde seulement dans l’onglet ouvert et ne le stocke jamais. Ne saisissez jamais votre mot de passe Google habituel. Certains comptes professionnels ou scolaires n’en proposent pas.',
      },
      {
        id: 'takeout',
        title: 'Un fichier de courrier Google Takeout',
        text: 'L’outil de Google pour télécharger une copie de votre courrier.',
        points: ['Ouvrez [Google Takeout](https://takeout.google.com/) et cliquez sur « Tout désélectionner ».', 'Cochez seulement « Mail », puis « Étape suivante » et « Créer une exportation ».', 'Google vous envoie un lien. Téléchargez le fichier zip et décompressez-le.', 'Dans l’application, ouvrez le fichier **.mbox**.'],
        note: 'Le fichier est lu sur votre appareil. Cette carte sert seulement à regarder : pour archiver ou supprimer, connectez la boîte.',
      },
      {
        id: 'work',
        title: 'Outlook au travail ou à l’école',
        text: 'Votre organisation peut demander à un administrateur d’approuver d’abord l’application. Les comptes personnels Outlook, Hotmail et Live n’en ont pas besoin.',
        points: [],
        wide: true,
      },
    ],
    endTitle: 'Envie de voir votre boîte ?',
    endText: 'Commencez par la boîte inventée, ou ouvrez votre propre courrier.',
  },
  ar: {
    title: 'طريقة الاستخدام',
    intro: 'خمس خطوات قصيرة، من فتح بريدك إلى صندوق مرتب. يمكنك تجربتها كلها في الصندوق التجريبي دون تسجيل دخول.',
    video: { title: 'شاهد الشرح', text: 'كل أجزاء التطبيق في 18 فصلًا قصيرًا. اختر فصلًا لتبدأ منه.' },
    stepsTitle: 'خمس خطوات',
    waysTitle: 'مساعدة في فتح بريدك',
    steps: [
      {
        id: 'open',
        title: 'افتح بريدك',
        text: 'اختر كيف تفتح بريدك في الصفحة الرئيسية.',
        points: ['**للتجربة فقط؟** افتح الصندوق التجريبي.', '**Outlook أو Hotmail أو Live:** سجّل الدخول بحساب Microsoft.', '**Gmail أو مزود آخر:** استخدم كلمة مرور تطبيق، أو افتح ملف تصدير.'],
        note: '«تسجيل الدخول بحساب Google» للمختبِرين المدعوّين فقط حاليًا. كل ما عدا ذلك متاح للجميع.',
        picture: 'start',
        alt: 'الصفحة الرئيسية وفيها طرق فتح صندوق البريد',
      },
      {
        id: 'map',
        title: 'اقرأ الخريطة',
        text: 'كل فقاعة مرسل.',
        points: ['**فقاعة كبيرة:** بريد كثير. **قريبة من «أنت»:** راسلتك مؤخرًا.', '**البرتقالي** للنشرات، و**الأزرق** للرسائل الآلية، و**الأخضر** للأشخاص.', 'مرّر للتكبير واسحب للتنقل.', 'اختر موضوعًا، مثل تسوق أو مالية أو سفر، لترى المرسلين المعنيين فقط.'],
        picture: 'map',
        alt: 'خريطة الفقاعات، فقاعة لكل مرسل',
      },
      {
        id: 'sender',
        title: 'افتح مرسلًا',
        text: 'اضغط على فقاعة لترى رسائلها.',
        points: ['اضغط على رسالة لتقرأها.', 'ألغِ الاشتراك بنقرة واحدة، إذا سمح المرسل بذلك.', 'علّمها كمقروءة، أو أرشفها، أو انقلها إلى المهملات.'],
        picture: 'sender',
        alt: 'لوحة المرسل وفيها رسائله والأزرار',
      },
      {
        id: 'cleanup',
        title: 'رتّب عدة مرسلين',
        text: 'تعامل مع مرسلين كثيرين دفعة واحدة.',
        points: ['اضغط **+** بجانب مرسل من المقترحات.', 'افتح قائمة التنظيف.', 'اختر ما تريد فعله. يسألك التطبيق دائمًا قبل أي تغيير.'],
        note: 'يمكن استعادة البريد من المهملات إلى أن يفرغها مزود بريدك.',
        picture: 'cleanup',
        alt: 'قائمة التنظيف وفيها المرسلون المختارون',
      },
      {
        id: 'leave',
        title: 'اخرج',
        text: 'سجّل الخروج عندما تنتهي.',
        points: ['افتح قائمة الحساب واختر **تسجيل الخروج**.', 'تُمسح الخريطة من هذا الجهاز ويُسجّل خروج التطبيق.', 'إن استخدمت كلمة مرور تطبيق، فاحذفها أيضًا عند مزود بريدك.'],
        picture: 'leave',
        alt: 'قائمة الحساب وفيها «تسجيل الخروج»',
      },
    ],
    ways: [
      {
        id: 'app-password',
        title: 'Gmail بكلمة مرور تطبيق',
        text: 'كلمة مرور خاصة ينشئها Google لتطبيق واحد.',
        points: ['فعّل [التحقق بخطوتين](https://myaccount.google.com/security) في حسابك على Google.', 'افتح [كلمات مرور التطبيقات](https://myaccount.google.com/apppasswords) واكتب «Bubble Map» واضغط إنشاء.', 'انسخ الأحرف الستة عشر. في التطبيق، اختر «Gmail بكلمة مرور تطبيق» والصقها مع عنوانك.'],
        note: 'كلمة مرور التطبيق تفتح صندوقك كله. يحتفظ بها التطبيق في التبويب المفتوح فقط ولا يخزنها أبدًا. لا تكتب كلمة مرور Google العادية أبدًا. بعض حسابات العمل والدراسة لا توفر كلمات مرور التطبيقات.',
      },
      {
        id: 'takeout',
        title: 'ملف بريد من Google Takeout',
        text: 'أداة Google لتنزيل نسخة من بريدك.',
        points: ['افتح [Google Takeout](https://takeout.google.com/) واضغط «إلغاء تحديد الكل».', 'حدد «Mail» فقط، ثم «الخطوة التالية» و«إنشاء عملية تصدير».', 'يرسل إليك Google رابطًا. نزّل الملف المضغوط وفك ضغطه.', 'في التطبيق، افتح ملف **‎.mbox**.'],
        note: 'يُقرأ الملف على جهازك. هذه الخريطة للاطلاع فقط: للأرشفة أو الحذف، اربط صندوق البريد.',
      },
      {
        id: 'work',
        title: 'Outlook في العمل أو الدراسة',
        text: 'قد تطلب مؤسستك موافقة المسؤول على التطبيق أولًا. لا تحتاج حسابات Outlook وHotmail وLive الشخصية إلى ذلك.',
        points: [],
        wide: true,
      },
    ],
    endTitle: 'هل تريد رؤية صندوقك؟',
    endText: 'ابدأ بالصندوق المُختلق، أو افتح بريدك.',
  },
}
