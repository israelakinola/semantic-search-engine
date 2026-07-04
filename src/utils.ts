import dotenv from 'dotenv';
import OpenAI from 'openai';
import { readFile } from 'fs/promises';

dotenv.config();

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

export function serializeProduct(product: any): string {
  const tags = Array.isArray(product.tags) ? product.tags.join(', ') : '';
  return `Title: ${product.title} | Category: ${product.category} | Description: ${product.description} | Tags: ${tags} | Brand: ${product.brand ?? 'N/A'}`;
}

export function dotProduct(vecA: number[], vecB: number[]): number {
  return vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
}

export async function loadDatabase() {
  const productsData = await readFile('./data/products.json', 'utf-8');
  const products = JSON.parse(productsData);

  const vectorsData = await readFile('./data/vectors.tsv', 'utf-8');
  const lines = vectorsData.trim().split('\n');

  const productsWithEmbeddings = products.map((product: any, index: number) => {
    const vectorString = lines[index];
    const vector = vectorString.split('\t').map(Number);
    return { ...product, embedding: vector };
  });

  return productsWithEmbeddings;
}

export async function rerankResults(
  query: string,
  candidates: any[],
  topN: number = 5
): Promise<any[]> {
  const documents = candidates.map((p) => serializeProduct(p));

  const response = await fetch('https://openrouter.ai/api/v1/rerank', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'cohere/rerank-v3.5',
      query,
      documents,
      top_n: topN,
    }),
  });

  const data = (await response.json()) as any;

  return data.results.map((r: any) => ({
    ...candidates[r.index],
    rerankScore: r.relevance_score,
  }));
}

export async function searchProducts(
  query: string,
  products: any[],
  minScore: number = 0.30
): Promise<any[]> {
  // 1. Embed the query
  const embResponse = await client.embeddings.create({
    model: 'openai/text-embedding-3-small',
    input: query,
    encoding_format: 'float',
  });
  const queryEmbedding = embResponse.data[0].embedding;

  // 2. Calculate dot product, 3. sort, 4. filter, 5. attach score, 6. top 20
  const candidates = products
    .map((product) => ({
      ...product,
      vectorScore: dotProduct(queryEmbedding, product.embedding),
    }))
    .filter((p) => p.vectorScore >= minScore)
    .sort((a, b) => b.vectorScore - a.vectorScore)
    .slice(0, 20);

  // 7. No results below threshold
  if (candidates.length === 0) {
    return [];
  }

  // 8. Rerank and return top 5
  return rerankResults(query, candidates, 5);
}
