export type Language = "fr" | "en" | "ar";

// [français, English, العربية]
const dictionary = {
  // Navigation
  dashboard: ["Tableau de bord", "Dashboard", "لوحة القيادة"],
  sales: ["Analyse des ventes", "Sales analytics", "تحليل المبيعات"],
  products: ["Produits", "Products", "المنتجات"],
  staff: ["Équipe", "Team", "الفريق"],
  pos: ["Caisse", "Till", "الصندوق"],
  workspace: ["ESPACE RESTAURANT", "RESTAURANT WORKSPACE", "مساحة المطعم"],

  // Roles
  owner: ["Propriétaire", "Owner", "المالك"],
  seller: ["Serveur", "Server", "النادل"],

  // Common
  loading: ["Chargement", "Loading", "تحميل"],
  loadError: [
    "Impossible de charger les données.",
    "Could not load the data.",
    "تعذّر تحميل البيانات.",
  ],
  saveError: ["L’enregistrement a échoué.", "Could not save.", "تعذّر الحفظ."],
  retry: ["Réessayer", "Try again", "إعادة المحاولة"],
  exportError: [
    "L’export a échoué. Vérifiez votre connexion puis réessayez.",
    "The export failed. Check your connection and try again.",
    "فشل التصدير. تحقق من الاتصال ثم أعد المحاولة.",
  ],
  errorNetwork: [
    "Connexion impossible. Vérifiez votre réseau puis réessayez.",
    "Cannot connect. Check your network and try again.",
    "تعذّر الاتصال. تحقق من الشبكة ثم أعد المحاولة.",
  ],
  errorForbidden: [
    "Votre compte n’a pas le droit de faire cette action.",
    "Your account is not allowed to do this.",
    "لا يملك حسابك صلاحية القيام بهذا الإجراء.",
  ],
  errorEmailTaken: [
    "Cette adresse e-mail est déjà utilisée.",
    "This email address is already in use.",
    "هذا البريد الإلكتروني مستخدم بالفعل.",
  ],
  errorWeakPassword: [
    "Mot de passe trop faible : 8 caractères minimum.",
    "Password too weak: at least 8 characters.",
    "كلمة المرور ضعيفة: 8 أحرف على الأقل.",
  ],
  errorSellerService: [
    "Le service de création de serveur ne répond pas. Réessayez plus tard.",
    "The server-account service is not responding. Try again later.",
    "خدمة إنشاء حساب النادل لا تستجيب. أعد المحاولة لاحقاً.",
  ],
  errorInvalidLogin: [
    "E-mail ou mot de passe incorrect.",
    "Wrong email or password.",
    "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  ],
  errorEmailNotConfirmed: [
    "Confirmez d’abord votre adresse e-mail.",
    "Confirm your email address first.",
    "يرجى تأكيد بريدك الإلكتروني أولاً.",
  ],
  errorCheckout: [
    "La vente n’a pas été enregistrée. Le panier est conservé, réessayez.",
    "The sale was not recorded. The cart is kept, try again.",
    "لم يتم تسجيل البيع. السلة محفوظة، أعد المحاولة.",
  ],
  errorCartChanged: [
    "Des prix ont changé ou un produit a été retiré. Le panier est mis à jour : vérifiez le total puis payez à nouveau.",
    "Some prices changed or a product was removed. The cart is updated: check the total, then pay again.",
    "تغيّرت بعض الأسعار أو أُزيل منتج. تم تحديث السلة: تحقق من المجموع ثم ادفع من جديد.",
  ],
  profileMissing: [
    "Aucun profil n’existe pour ce compte. Contactez le propriétaire.",
    "No profile exists for this account. Contact the owner.",
    "لا يوجد ملف لهذا الحساب. تواصل مع المالك.",
  ],
  profileLoadError: [
    "Impossible de charger votre profil.",
    "Could not load your profile.",
    "تعذّر تحميل ملفك الشخصي.",
  ],
  sessionError: [
    "Impossible de vérifier votre session. Reconnectez-vous.",
    "Could not verify your session. Please log in again.",
    "تعذّر التحقق من جلستك. سجّل الدخول من جديد.",
  ],
  authConfigError: [
    "La connexion à Supabase n’est pas configurée.",
    "Supabase is not configured.",
    "لم يتم إعداد الاتصال بـ Supabase.",
  ],
  noSales: ["Aucune vente pour le moment", "No sales yet", "لا توجد مبيعات حالياً"],
  noSalesSub: [
    "Les chiffres apparaîtront après la première vente.",
    "Figures will appear after the first sale.",
    "ستظهر الأرقام بعد أول عملية بيع.",
  ],
  noResults: ["Aucun résultat", "No results", "لا توجد نتائج"],
  today: ["Aujourd’hui", "Today", "اليوم"],
  week: ["Cette semaine", "This week", "هذا الأسبوع"],
  month: ["Ce mois-ci", "This month", "هذا الشهر"],
  custom: ["Personnalisé", "Custom range", "فترة مخصصة"],
  period: ["Période", "Period", "الفترة"],
  from: ["Du", "From", "من"],
  to: ["Au", "To", "إلى"],
  apply: ["Appliquer", "Apply", "تطبيق"],
  customError: ["Choisissez une période valide.", "Choose a valid date range.", "اختر فترة صحيحة."],
  refresh: ["Actualiser", "Refresh", "تحديث"],
  exportReport: ["Exporter", "Export", "تصدير"],
  save: ["Enregistrer", "Save", "حفظ"],
  saved: ["Modifications enregistrées", "Changes saved", "تم حفظ التغييرات"],
  cancel: ["Annuler", "Cancel", "إلغاء"],
  name: ["Nom", "Name", "الاسم"],
  email: ["Adresse e-mail", "Email address", "البريد الإلكتروني"],
  active: ["Actif", "Active", "نشط"],
  total: ["Total", "Total", "المجموع"],
  language: ["Langue", "Language", "اللغة"],
  darkMode: ["Mode sombre", "Dark mode", "الوضع الداكن"],
  copyright: [
    "Matbakh. Fait pour les restaurateurs tunisiens.",
    "Matbakh. Made for Tunisian restaurants.",
    "مطبخ. لأصحاب المطاعم التونسية.",
  ],

  // Dashboard
  greeting: ["Bonjour", "Hello", "مرحباً"],
  overview: [
    "Voici les ventes de votre restaurant aujourd’hui.",
    "Here are your restaurant’s sales today.",
    "إليك مبيعات مطعمك اليوم.",
  ],
  todayRevenue: ["Chiffre d’affaires du jour", "Today’s revenue", "إيرادات اليوم"],
  revenue: ["Chiffre d’affaires", "Revenue", "الإيرادات"],
  orders: ["Commandes", "Orders", "الطلبات"],
  avgTicket: ["Ticket moyen", "Average ticket", "متوسط الفاتورة"],
  profit: ["Bénéfice", "Profit", "الربح"],
  revenueByDay: ["Chiffre d’affaires par jour", "Revenue by day", "الإيرادات حسب اليوم"],
  revenueByWeek: ["Chiffre d’affaires par semaine", "Revenue by week", "الإيرادات حسب الأسبوع"],
  revenueByMonth: ["Chiffre d’affaires par mois", "Revenue by month", "الإيرادات حسب الشهر"],
  byHour: ["Ventes par heure", "Sales by hour", "المبيعات حسب الساعة"],
  bestDishes: ["Les produits les plus vendus", "Best-selling products", "المنتجات الأكثر مبيعاً"],
  bottomDishes: ["Les produits les moins vendus", "Least-selling products", "المنتجات الأقل مبيعاً"],
  product: ["Produit", "Product", "المنتج"],
  sold: ["Qté vendue", "Qty sold", "الكمية"],

  // Sales analytics
  salesSub: [
    "Vos ventes sur la période choisie.",
    "Your sales over the selected period.",
    "مبيعاتك خلال الفترة المختارة.",
  ],
  bySeller: ["Ventes par serveur", "Sales per server", "المبيعات حسب النادل"],
  byPayment: ["Modes de paiement", "Payment methods", "طرق الدفع"],
  productsSold: ["Produits vendus", "Products sold", "المنتجات المباعة"],
  payment: ["Mode de paiement", "Payment method", "طريقة الدفع"],
  cash: ["Espèces", "Cash", "نقداً"],
  card: ["Carte bancaire", "Card", "بطاقة بنكية"],
  voucher: ["Ticket resto", "Voucher", "قسيمة"],
  online: ["En ligne", "Online", "عبر الإنترنت"],

  // Products
  productsSub: [
    "Votre carte, vos prix en TND.",
    "Your menu and prices in TND.",
    "قائمتك وأسعارك بالدينار.",
  ],
  addProduct: ["Ajouter un produit", "Add product", "إضافة منتج"],
  editProduct: ["Modifier le produit", "Edit product", "تعديل المنتج"],
  edit: ["Modifier", "Edit", "تعديل"],
  price: ["Prix (TND)", "Price (TND)", "السعر (د.ت)"],
  priceError: [
    "Saisissez un prix positif avec 3 décimales au plus.",
    "Enter a positive price with at most 3 decimals.",
    "أدخل سعراً موجباً بثلاثة أرقام عشرية على الأكثر.",
  ],
  noProducts: ["Aucun produit pour le moment", "No products yet", "لا توجد منتجات حالياً"],

  // Team
  staffSub: [
    "Les serveurs qui encaissent dans votre restaurant.",
    "The servers who take orders in your restaurant.",
    "النُّدُل الذين يسجلون الطلبات في مطعمك.",
  ],
  addSeller: ["Ajouter un serveur", "Add server", "إضافة نادل"],
  sellerCreated: [
    "Serveur ajouté. Il peut se connecter avec son e-mail et son mot de passe.",
    "Server added. They can log in with their email and password.",
    "تمت إضافة النادل. يمكنه تسجيل الدخول ببريده الإلكتروني وكلمة المرور.",
  ],
  noSellers: ["Aucun serveur pour le moment", "No servers yet", "لا يوجد نُدُل حالياً"],

  // Till
  posSub: [
    "Choisissez les produits, puis encaissez.",
    "Pick products, then take payment.",
    "اختر المنتجات ثم سجّل الدفع.",
  ],
  cart: ["Panier", "Cart", "السلة"],
  emptyCart: ["Le panier est vide", "The cart is empty", "السلة فارغة"],
  pay: ["Payer", "Pay", "دفع"],
  paid: ["Vente enregistrée", "Sale recorded", "تم تسجيل البيع"],
  mySalesToday: ["Mes ventes du jour", "My sales today", "مبيعاتي اليوم"],
  time: ["Heure", "Time", "الوقت"],
  items: ["Articles", "Items", "المواد"],
  remove: ["Retirer", "Remove", "إزالة"],
} as const;

const authDictionary = {
  login: ["Se connecter", "Log in", "تسجيل الدخول"],
  signup: ["Créer un compte", "Sign up", "إنشاء حساب"],
  loginTitle: ["Ravi de vous revoir", "Welcome back", "مرحباً بعودتك"],
  loginDescription: [
    "Connectez-vous pour gérer votre restaurant.",
    "Sign in to manage your restaurant.",
    "سجّل الدخول لإدارة مطعمك.",
  ],
  signupTitle: ["Créer votre compte", "Create your account", "أنشئ حسابك"],
  signupDescription: [
    "Commencez à gérer votre restaurant avec Matbakh.",
    "Start managing your restaurant with Matbakh.",
    "ابدأ إدارة مطعمك مع مطبخ.",
  ],
  password: ["Mot de passe", "Password", "كلمة المرور"],
  passwordHint: ["8 caractères minimum", "At least 8 characters", "8 أحرف على الأقل"],
  noAccount: ["Pas encore de compte ?", "New to Matbakh?", "ليس لديك حساب؟"],
  haveAccount: ["Vous avez déjà un compte ?", "Already have an account?", "لديك حساب بالفعل؟"],
  confirmEmail: [
    "Vérifiez votre e-mail pour confirmer votre compte.",
    "Check your email to confirm your account.",
    "تحقق من بريدك الإلكتروني لتأكيد حسابك.",
  ],
  authUnexpectedError: [
    "Une erreur est survenue. Veuillez réessayer.",
    "Something went wrong. Please try again.",
    "حدث خطأ. يرجى المحاولة مرة أخرى.",
  ],
  signOut: ["Se déconnecter", "Sign out", "تسجيل الخروج"],
} as const;

export type TranslationKey = keyof typeof dictionary | keyof typeof authDictionary;

export function translate(key: TranslationKey, lang: Language) {
  const translations =
    key in dictionary
      ? dictionary[key as keyof typeof dictionary]
      : authDictionary[key as keyof typeof authDictionary];
  return translations[lang === "fr" ? 0 : lang === "en" ? 1 : 2];
}

export function locale(lang: Language) {
  return lang === "ar" ? "ar-TN" : lang === "fr" ? "fr-FR" : "en-GB";
}

/** Tunisian dinar: always three decimals. */
export function money(value: number) {
  return `${value.toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
}

/** A price typed by the owner: positive, at most three decimals. Returns null if invalid. */
export function parsePrice(input: string): number | null {
  const text = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(text)) return null;
  const value = Number(text);
  return value > 0 ? value : null;
}

export type Period = "today" | "week" | "month" | "custom";
