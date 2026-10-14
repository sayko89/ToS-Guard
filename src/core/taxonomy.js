// Risk kategorileri. Ağırlıklar ve öneriler deterministiktir: LLM bunları değiştiremez.
// weight: kategorinin kullanıcıya potansiyel etkisi (1-4).
// advice: kullanıcıya gösterilen sabit, gözden geçirilmiş öneri metni (LLM üretmez).

export const CATEGORIES = {
  auto_renewal: {
    label: 'Otomatik yenileme',
    weight: 3,
    advice: 'Abonelik bitiş tarihini takvime not edin; istemiyorsanız otomatik yenilemeyi hesap ayarlarından kapatın.',
  },
  price_change: {
    label: 'Tek taraflı fiyat değişikliği',
    weight: 3,
    advice: 'Fiyat değişikliği bildirimlerini (e-posta) takip edin; kabul etmiyorsanız yürürlük tarihinden önce iptal edin.',
  },
  no_refund: {
    label: 'İade yapılmaması',
    weight: 3,
    advice: 'Ödeme yapmadan önce deneme süresi ve iptal koşullarını kontrol edin; tüketici haklarınız için resmi kaynaklara bakın.',
  },
  unilateral_change: {
    label: 'Şartları tek taraflı değiştirme',
    weight: 2,
    advice: 'Şart güncellemesi e-postalarını okuyun; hizmeti kullanmaya devam etmek çoğu zaman yeni şartları kabul sayılır.',
  },
  termination: {
    label: 'Hesabı tek taraflı kapatma',
    weight: 2,
    advice: 'Önemli içeriklerinizin yedeğini başka bir yerde tutun; hesabınız uyarısız kapatılabilir.',
  },
  arbitration_class_waiver: {
    label: 'Tahkim / toplu dava feragati',
    weight: 4,
    advice: 'Tahkimden çıkış (opt-out) hakkı ve süresi varsa bu süreyi kaçırmayın.',
  },
  liability_limitation: {
    label: 'Sorumluluk sınırlaması',
    weight: 2,
    advice: 'Hizmette bir kayıp yaşarsanız şirketin sorumluluğunun sınırlı olabileceğini hesaba katın.',
  },
  content_license: {
    label: 'İçeriğinize geniş lisans',
    weight: 3,
    advice: 'Paylaştığınız içerik üzerinde şirkete geniş kullanım hakkı tanıyorsunuz; hassas içerik yüklemeyin.',
  },
  data_sharing: {
    label: 'Veri paylaşımı / reklam',
    weight: 3,
    advice: 'Gizlilik ayarlarından kişiselleştirilmiş reklam ve veri paylaşımı seçeneklerini gözden geçirin.',
  },
  ai_training: {
    label: 'Yapay zekâ eğitiminde kullanım',
    weight: 3,
    advice: 'Varsa içeriklerinizin yapay zekâ eğitiminde kullanılmasını engelleyen ayarı arayın.',
  },
  indemnification: {
    label: 'Tazmin yükümlülüğü',
    weight: 2,
    advice: 'Kural ihlali halinde şirketin uğradığı zararı ve avukatlık masraflarını üstlenebileceğinizi bilin.',
  },
  jurisdiction: {
    label: 'Yabancı yargı yeri / hukuk',
    weight: 1,
    advice: 'Uyuşmazlıkta hangi ülkenin hukukunun ve mahkemesinin yetkili olduğuna dikkat edin.',
  },
  other: {
    label: 'Diğer',
    weight: 1,
    advice: 'Maddeyi orijinal metinden dikkatle okuyun.',
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);
export const SEVERITIES = ['low', 'medium', 'high'];
export const SEVERITY_LABELS = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };
export const SEVERITY_MULT = { low: 1, medium: 2, high: 3 };
