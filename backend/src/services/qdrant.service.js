import { QdrantClient } from '@qdrant/js-client-rest';

class QdrantService {
  constructor() {
    this.client = new QdrantClient({
      url: process.env.QDRANT_URL || 'http://localhost:6333',
      apiKey: process.env.QDRANT_API_KEY || undefined,
    });
    this.collectionName = 'devflow_collection_v2';
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    try {
      const collections = await this.client.getCollections();
      const exists = collections.collections.some(c => c.name === this.collectionName);

      if (!exists) {
        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: 3072, // Gemini gemini-embedding-2 is 3072 dimensions
            distance: 'Cosine',
          },
        });
        console.log(`Qdrant collection '${this.collectionName}' created.`);
      }
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize Qdrant:', error);
    }
  }

  async upsertPoints(points) {
    await this.initialize();
    try {
      await this.client.upsert(this.collectionName, { wait: true, points });
    } catch (error) {
      console.error('Failed to upsert points to Qdrant:', error);
    }
  }

  async searchSimilar(vector, limit = 3) {
    await this.initialize();
    try {
      const searchResults = await this.client.search(this.collectionName, {
        vector: vector,
        limit: limit,
        with_payload: true,
      });
      return searchResults;
    } catch (error) {
      console.error('Failed to search Qdrant:', error);
      return [];
    }
  }
}

export default new QdrantService();
