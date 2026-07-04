import dotenv from 'dotenv';
import OpenAI from 'openai';
import { loadDatabase, dotProduct } from './utils.js';

dotenv.config();

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function topMatches(query: string, products: any[], topK = 3) {
  const embResponse = await client.embeddings.create({
    model: 'openai/text-embedding-3-small',
    input: query,
    encoding_format: 'float',
  });
  const queryEmbedding = embResponse.data[0].embedding;

  return products
    .map((p) => ({ title: p.title, score: dotProduct(queryEmbedding, p.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

async function main() {
  console.log('Loading database...');
  const products = await loadDatabase();

  const goodQuery = 'Nice smelling scent';
  console.log(`\n[GOOD MATCH] Query: "${goodQuery}"`);
  const goodResults = await topMatches(goodQuery, products);
  goodResults.forEach((r, i) =>
    console.log(`  ${i + 1}. [${r.score.toFixed(4)}] ${r.title}`)
  );

  const badQuery = 'A textbook on quantum physics';
  console.log(`\n[BAD MATCH] Query: "${badQuery}"`);
  const badResults = await topMatches(badQuery, products);
  badResults.forEach((r, i) =>
    console.log(`  ${i + 1}. [${r.score.toFixed(4)}] ${r.title}`)
  );

  console.log('\nPick a threshold between the two score ranges above.');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
