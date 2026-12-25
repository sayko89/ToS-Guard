// JSON Schema doğrulayıcısını derleme zamanında koda dönüştürür (Ajv standalone).
// Neden: Chrome MV3 eklenti sayfaları 'unsafe-eval' yasaklar; Ajv'nin çalışma anında
// new Function ile derlemesi CSP'ye takılır. Önceden üretilmiş kod hem CSP uyumlu hem deterministiktir.
import Ajv from 'ajv';
import standaloneCode from 'ajv/dist/standalone/index.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { VALIDATION_SCHEMA } from '../src/core/schema.js';

const ajv = new Ajv({ allErrors: true, strict: true, code: { source: true, esm: true } });
ajv.addSchema({ $id: 'response', ...VALIDATION_SCHEMA });
ajv.addSchema({ $id: 'clause', ...VALIDATION_SCHEMA.properties.clauses.items });
// Ajv esm modunda bile ucs2length için require() üretir; saf ESM için yerinde tanımlıyoruz.
const UCS2 = `function(str){let len=0,pos=0,value;while(pos<str.length){len++;value=str.charCodeAt(pos++);if(value>=0xd800&&value<=0xdbff&&pos<str.length){value=str.charCodeAt(pos);if((value&0xfc00)===0xdc00)pos++;}}return len;}`;
const code = standaloneCode(ajv, { validateResponse: 'response', validateClause: 'clause' }).replaceAll(
  'require("ajv/dist/runtime/ucs2length").default',
  UCS2,
);
if (/require\(/.test(code)) throw new Error('require() left in the generated code');
mkdirSync(new URL('../src/core/generated/', import.meta.url), { recursive: true });
writeFileSync(
  new URL('../src/core/generated/validate-llm.js', import.meta.url),
  '// GENERATED, do not edit by hand. Source: src/core/schema.js, generator: scripts/gen-validator.mjs\n' + code,
);
console.log('validator generated');
