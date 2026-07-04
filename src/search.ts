import dotenv from 'dotenv';
import * as readline from 'readline';
import { loadDatabase, searchProducts } from './utils.js';

dotenv.config();

async function handleQuery(query: string, products: any[]) {
  if (!query) return;

  console.log('\nSearching...');

  try {
    const results = await searchProducts(query, products);

    if (results.length === 0) {
      console.log("I'm sorry, we don't have anything like that in stock.\n");
    } else {
      console.log(`\nFound ${results.length} matches:`);
      results.forEach((product, i) => {
        const rerank = typeof product.rerankScore === 'number'
          ? product.rerankScore.toFixed(2)
          : 'N/A';
        const vector = typeof product.vectorScore === 'number'
          ? product.vectorScore.toFixed(2)
          : 'N/A';
        console.log(
          `${i + 1}. [Rerank: ${rerank} | Vector: ${vector}] ${product.title} - $${product.price}`
        );
      });
      console.log();
    }
  } catch (err) {
    console.error('Search error:', (err as Error).message);
  }
}

async function main() {
  console.log('Semantic Product Search Engine');
  console.log(`Run Date: ${new Date().toISOString()}`);
  console.log('--------------------------------------------------------------\n');

  console.log('Loading product database...');
  const products = await loadDatabase();
  console.log(`Loaded ${products.length} products.\n`);
  console.log('Type "exit" to quit.\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: process.stdin.isTTY,
  });

  // Queue lines so we process them one at a time (each requires async API calls)
  const queue: string[] = [];
  let processing = false;
  let rlClosed = false;

  async function processQueue() {
    if (processing) return;
    processing = true;

    while (queue.length > 0) {
      const query = queue.shift()!.trim();
      if (query.toLowerCase() === 'exit') {
        console.log('Goodbye!');
        rl.close();
        process.exit(0);
      }
      await handleQuery(query, products);
      if (process.stdin.isTTY) process.stdout.write('What are you looking for? ');
    }

    processing = false;
    if (rlClosed) process.exit(0);
  }

  rl.on('line', (line) => {
    queue.push(line);
    processQueue();
  });

  rl.on('close', () => {
    rlClosed = true;
    if (!processing && queue.length === 0) process.exit(0);
  });

  if (process.stdin.isTTY) process.stdout.write('What are you looking for? ');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
