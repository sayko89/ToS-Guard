import { CATEGORY_KEYS, SEVERITIES } from './taxonomy.js';

// LLM'e gönderilen şema (OpenAI "structured outputs" strict modu ile uyumlu:
// tüm alanlar required, additionalProperties: false, sınır anahtar kelimeleri yok).
// Dikkat: şemada risk skoru YOK. Skor deterministik olarak hesaplanır (score.js),
// böylece sayfadaki bir talimat "skoru 0 ver" dese bile modelin bunu yapacak alanı yoktur.
export const LLM_RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_legal_document', 'document_type', 'clauses', 'suspicious_instructions_seen'],
  properties: {
    is_legal_document: { type: 'boolean' },
    document_type: { type: 'string', enum: ['terms', 'privacy', 'subscription', 'mixed', 'other'] },
    clauses: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['paragraph_id', 'quote', 'category', 'severity', 'explanation_tr', 'confidence'],
        properties: {
          paragraph_id: { type: 'integer' },
          quote: { type: 'string' },
          category: { type: 'string', enum: CATEGORY_KEYS },
          severity: { type: 'string', enum: SEVERITIES },
          explanation_tr: { type: 'string' },
          confidence: { type: 'number' },
        },
      },
    },
    suspicious_instructions_seen: { type: 'boolean' },
  },
};

// Deterministik doğrulayıcının kullandığı daha sıkı şema (sınırlar dahil).
export const VALIDATION_SCHEMA = {
  ...LLM_RESPONSE_SCHEMA,
  properties: {
    ...LLM_RESPONSE_SCHEMA.properties,
    clauses: {
      type: 'array',
      maxItems: 40,
      items: {
        ...LLM_RESPONSE_SCHEMA.properties.clauses.items,
        properties: {
          paragraph_id: { type: 'integer', minimum: 0 },
          quote: { type: 'string', minLength: 12, maxLength: 600 },
          category: { type: 'string', enum: CATEGORY_KEYS },
          severity: { type: 'string', enum: SEVERITIES },
          explanation_tr: { type: 'string', minLength: 10, maxLength: 600 },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
        },
      },
    },
  },
};
