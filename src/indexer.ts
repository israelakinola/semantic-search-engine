import dotenv from 'dotenv';
import OpenAI from 'openai';
import { writeFile } from 'fs/promises';
import { serializeProduct } from './utils.js';

dotenv.config();

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function main() {
  // 1. Fetch all products
  console.log('Fetching products from DummyJSON...');
  const res = await fetch('https://dummyjson.com/products?limit=200');
  const data = (await res.json()) as any;
  const products: any[] = data.products;
  console.log(`Fetched ${products.length} products.`);

  // 2. Save products.json
  await writeFile('./data/products.json', JSON.stringify(products, null, 2));
  console.log('Saved data/products.json');

  // 3. Serialize each product into a high-signal string
  const serialized = products.map((p) => serializeProduct(p));

  // 4. Embed all serialized strings in a single batch call
  console.log('Embedding products (this may take a moment)...');
  const embResponse = await client.embeddings.create({
    model: 'openai/text-embedding-3-small',
    input: serialized,
    encoding_format: 'float',
  });
  console.log('Embeddings created.');

  // 5. Save vectors.tsv — one vector per line, values tab-separated
  const vectorLines = embResponse.data.map((item) => item.embedding.join('\t'));
  await writeFile('./data/vectors.tsv', vectorLines.join('\n'));
  console.log('Saved data/vectors.tsv');

  // 6. Save metadata.tsv — header row + title/category per product
  //    Sanitize: strip any tabs or newlines from field values
  const sanitize = (s: string) => s.replace(/\t/g, ' ').replace(/\n/g, ' ');
  const metaLines = ['Title\tCategory'];
  for (const product of products) {
    metaLines.push(`${sanitize(product.title)}\t${sanitize(product.category)}`);
  }
  await writeFile('./data/metadata.tsv', metaLines.join('\n'));
  console.log('Saved data/metadata.tsv');

  console.log('\nIndexing complete!');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
