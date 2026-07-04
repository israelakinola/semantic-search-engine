# Semantic Search Engine

A semantic search engine for a product catalog built with vector embeddings and reranking. Instead of matching exact keywords, it understands the **intent** behind a query and finds the most relevant products.

## How It Works

1. **Indexer** — Fetches 194 products from the DummyJSON API, serializes each into a clean text string, and embeds them in batch using OpenAI's `text-embedding-3-small` model. The resulting vectors are saved to disk.
2. **Search** — At query time, the user's input is embedded into the same vector space. Dot product similarity is calculated against all stored product vectors, and candidates above a similarity threshold are passed to a Cohere reranker for a more precise final ranking.
3. **Reranker** — A cross-encoder reads the query and each candidate product together, producing a relevance score that's more accurate than vector similarity alone.

## Stack

- **Language:** TypeScript (Node.js)
- **Embedding Model:** `openai/text-embedding-3-small` via OpenRouter
- **Reranking Model:** `cohere/rerank-v3.5` via OpenRouter
- **Similarity:** Dot product (equivalent to cosine similarity for normalized vectors)
- **Dataset:** [DummyJSON Products API](https://dummyjson.com/products)

## Project Structure

```
├── src/
│   ├── utils.ts       # serializeProduct, dotProduct, loadDatabase, searchProducts, rerankResults
│   ├── indexer.ts     # Fetches products, generates embeddings, writes data files
│   ├── search.ts      # Interactive search CLI
│   └── threshold.ts   # Script to determine the MIN_SIMILARITY_SCORE cutoff
├── data/
│   ├── products.json  # Raw product catalog
│   ├── vectors.tsv    # Pre-computed embeddings (one vector per line)
│   └── metadata.tsv   # Product labels for visualization
├── .env.example
├── package.json
└── tsconfig.json
```

## Setup

```bash
# Install dependencies
npm install

# Copy env file and add your OpenRouter API key
cp .env.example .env
```

## Usage

**Step 1 — Build the index** (only needs to run once):
```bash
npm run index
```

**Step 2 — Run the search CLI:**
```bash
npm run search
```

**Example queries:**
```
What are you looking for? I need a nice smelling anniversary gift for my wife.

Found 5 matches:
1. [Rerank: 0.47 | Vector: 0.31] Gucci Bloom Eau de - $79.99
2. [Rerank: 0.35 | Vector: 0.32] Dior J'adore - $89.99
3. [Rerank: 0.32 | Vector: 0.28] Chanel Coco Noir Eau De - $129.99
...

What are you looking for? Do you sell any lawnmowers or gardening tools?

I'm sorry, we don't have anything like that in stock.
```

## Visualizing the Embedding Space

Upload `data/vectors.tsv` and `data/metadata.tsv` to the [TensorFlow Embedding Projector](https://projector.tensorflow.org/) to see how products cluster in 3D space. Related categories (fragrances, groceries, smartphones) group together naturally.

## Threshold Analysis

The similarity threshold was determined by comparing a known good match against a known bad match:

| Query | Top Result | Score |
|---|---|---|
| "Nice smelling scent" | Gucci Bloom Eau de | 0.41 |
| "A textbook on quantum physics" | Huawei Matebook X Pro | 0.15 |

`MIN_SIMILARITY_SCORE = 0.30` — sits comfortably between the two ranges.
