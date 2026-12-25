// Risk kategorileri. Ağırlıklar ve öneriler deterministiktir: LLM bunları değiştiremez.
// weight: kategorinin kullanıcıya potansiyel etkisi (1-4).
// advice: kullanıcıya gösterilen sabit, gözden geçirilmiş öneri metni (LLM üretmez).

export const CATEGORIES = {
  auto_renewal: {
    label: 'Automatic renewal',
    weight: 3,
    advice: 'Put the renewal date in your calendar; if you do not want it to renew, turn off automatic renewal in your account settings.',
  },
  price_change: {
    label: 'Unilateral price change',
    weight: 3,
    advice: 'Watch for price change notices by email; if you do not accept the new price, cancel before it takes effect.',
  },
  no_refund: {
    label: 'No refunds',
    weight: 3,
    advice: 'Check the trial period and cancellation terms before you pay; see official sources for your consumer rights.',
  },
  unilateral_change: {
    label: 'Unilateral change of terms',
    weight: 2,
    advice: 'Read emails about updated terms; continuing to use the service often counts as accepting them.',
  },
  termination: {
    label: 'Unilateral account closure',
    weight: 2,
    advice: 'Keep a backup of important content somewhere else; your account may be closed without warning.',
  },
  arbitration_class_waiver: {
    label: 'Arbitration / class waiver',
    weight: 4,
    advice: 'If there is a right to opt out of arbitration, do not miss the deadline.',
  },
  liability_limitation: {
    label: 'Limitation of liability',
    weight: 2,
    advice: 'Keep in mind that the company\'s liability may be limited if you suffer a loss.',
  },
  content_license: {
    label: 'Broad license to your content',
    weight: 3,
    advice: 'You give the company broad rights over the content you share; do not upload sensitive content.',
  },
  data_sharing: {
    label: 'Data sharing / ads',
    weight: 3,
    advice: 'Review the personalized ads and data sharing options in your privacy settings.',
  },
  ai_training: {
    label: 'Use for AI training',
    weight: 3,
    advice: 'Look for a setting that stops your content from being used for AI training.',
  },
  indemnification: {
    label: 'Indemnification',
    weight: 2,
    advice: 'Be aware that if you break the rules, you may have to cover the company\'s losses and legal fees.',
  },
  jurisdiction: {
    label: 'Foreign jurisdiction / law',
    weight: 1,
    advice: 'Check which country\'s law and courts apply to a dispute.',
  },
  other: {
    label: 'Other',
    weight: 1,
    advice: 'Read the clause carefully in the original text.',
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);
export const SEVERITIES = ['low', 'medium', 'high'];
export const SEVERITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };
export const SEVERITY_MULT = { low: 1, medium: 2, high: 3 };
