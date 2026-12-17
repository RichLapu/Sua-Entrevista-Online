// Lista os modelos Gemini que a sua chave pode usar para gerar texto.
// Uso: npm run ai:models   (lê GEMINI_API_KEY do .env.local)
import { GoogleGenAI } from '@google/genai'

const apiKey = process.env.GEMINI_API_KEY
if (!apiKey) {
  console.error('Defina GEMINI_API_KEY no .env.local (veja .env.example).')
  process.exit(1)
}

const ai = new GoogleGenAI({ apiKey })
const rows = []
for await (const model of await ai.models.list()) {
  if (!model.supportedActions?.includes('generateContent')) continue
  rows.push({
    id: model.name?.replace(/^models\//, ''),
    entrada: model.inputTokenLimit,
    saida: model.outputTokenLimit,
    thinking: model.thinking ? 'sim' : '',
  })
}
rows.sort((a, b) => String(a.id).localeCompare(String(b.id)))
console.table(rows)
console.log('\nConfigure GEMINI_MODEL_FAST e GEMINI_MODEL_EVAL com IDs desta lista.')
