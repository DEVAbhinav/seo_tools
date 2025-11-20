/**
 * DBaaS Client Library for MongoDB REST API
 * Wrapper around the DBaaS REST API for MongoDB operations
 */

interface DBaaSConfig {
  apiUrl: string;
  apiKey: string;
  useSubdomain?: boolean;
  subdomainUrl?: string;
}

interface QueryOptions {
  sort?: Record<string, 1 | -1>;
  limit?: number;
  skip?: number;
  projection?: Record<string, 0 | 1>;
}

interface BatchQuery {
  database: string;
  collection: string;
  operation: string;
  query?: any;
  document?: any;
  documents?: any[];
  update?: any;
  pipeline?: any[];
  options?: any;
}

interface DBaaSResponse {
  success: boolean;
  result: any;
  error?: string;
}

export class DBaaSClient {
  private apiUrl: string;
  private apiKey: string;
  private useSubdomain: boolean;
  private subdomainUrl?: string;

  constructor(config: DBaaSConfig) {
    this.apiUrl = config.apiUrl;
    this.apiKey = config.apiKey;
    this.useSubdomain = config.useSubdomain || false;
    this.subdomainUrl = config.subdomainUrl;
  }

  /**
   * Get the base URL for API requests
   */
  private getBaseUrl(): string {
    if (this.useSubdomain && this.subdomainUrl) {
      return `https://${this.subdomainUrl}/api/v1`;
    }
    return this.apiUrl;
  }

  /**
   * Make a request to the DBaaS API
   */
  private async request(endpoint: string, method: string = 'GET', body?: any): Promise<any> {
    const url = `${this.getBaseUrl()}${endpoint}`;
    
    const headers: Record<string, string> = {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
    };

    // Add origin header if running in browser
    if (typeof window !== 'undefined') {
      headers['Origin'] = window.location.origin;
    }

    const options: RequestInit = {
      method,
      headers,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred');
    }
  }

  /**
   * Health check
   */
  async health(): Promise<any> {
    return this.request('/health', 'GET');
  }

  /**
   * List all databases
   */
  async listDatabases(): Promise<string[]> {
    const response = await this.request('/databases', 'GET');
    return response.databases;
  }

  /**
   * Create a new database
   */
  async createDatabase(database: string): Promise<DBaaSResponse> {
    return this.request('/databases', 'POST', { database });
  }

  /**
   * Delete a database
   */
  async dropDatabase(database: string): Promise<DBaaSResponse> {
    return this.request(`/databases/${database}`, 'DELETE');
  }

  /**
   * List collections in a database
   */
  async listCollections(database: string): Promise<string[]> {
    const response = await this.request(`/databases/${database}/collections`, 'GET');
    return response.collections;
  }

  /**
   * Create a collection with optional schema validation
   */
  async createCollection(database: string, collection: string, options?: any): Promise<DBaaSResponse> {
    return this.request(`/databases/${database}/collections`, 'POST', {
      collection,
      options
    });
  }

  /**
   * Drop a collection
   */
  async dropCollection(database: string, collection: string): Promise<DBaaSResponse> {
    return this.request(`/databases/${database}/collections/${collection}`, 'DELETE');
  }

  /**
   * Find documents
   */
  async find(database: string, collection: string, query: any = {}, options?: QueryOptions): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'find',
      query,
      options
    });
  }

  /**
   * Find one document
   */
  async findOne(database: string, collection: string, query: any = {}, options?: QueryOptions): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'findOne',
      query,
      options
    });
  }

  /**
   * Insert one document
   */
  async insertOne(database: string, collection: string, document: any): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'insertOne',
      document
    });
  }

  /**
   * Insert multiple documents
   */
  async insertMany(database: string, collection: string, documents: any[]): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'insertMany',
      documents
    });
  }

  /**
   * Update one document
   */
  async updateOne(database: string, collection: string, query: any, update: any): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'updateOne',
      query,
      update
    });
  }

  /**
   * Update multiple documents
   */
  async updateMany(database: string, collection: string, query: any, update: any): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'updateMany',
      query,
      update
    });
  }

  /**
   * Delete one document
   */
  async deleteOne(database: string, collection: string, query: any): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'deleteOne',
      query
    });
  }

  /**
   * Delete multiple documents
   */
  async deleteMany(database: string, collection: string, query: any): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'deleteMany',
      query
    });
  }

  /**
   * Count documents
   */
  async countDocuments(database: string, collection: string, query: any = {}): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'countDocuments',
      query
    });
  }

  /**
   * Aggregate pipeline
   */
  async aggregate(database: string, collection: string, pipeline: any[]): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'aggregate',
      pipeline
    });
  }

  /**
   * Get distinct values
   */
  async distinct(database: string, collection: string, field: string, query: any = {}): Promise<DBaaSResponse> {
    return this.request('/query', 'POST', {
      database,
      collection,
      operation: 'distinct',
      field,
      query
    });
  }

  /**
   * Create an index
   */
  async createIndex(database: string, collection: string, keys: any, options?: any): Promise<DBaaSResponse> {
    return this.request(`/databases/${database}/collections/${collection}/indexes`, 'POST', {
      keys,
      options
    });
  }

  /**
   * List indexes
   */
  async listIndexes(database: string, collection: string): Promise<any[]> {
    const response = await this.request(`/databases/${database}/collections/${collection}/indexes`, 'GET');
    return response.indexes;
  }

  /**
   * Drop an index
   */
  async dropIndex(database: string, collection: string, indexName: string): Promise<DBaaSResponse> {
    return this.request(`/databases/${database}/collections/${collection}/indexes/${indexName}`, 'DELETE');
  }

  /**
   * Execute multiple queries in a batch
   */
  async executeBatch(queries: BatchQuery[]): Promise<DBaaSResponse[]> {
    const response = await this.request('/batch', 'POST', { queries });
    return response.results;
  }

  /**
   * Get usage statistics
   */
  async getUsage(): Promise<any> {
    return this.request('/usage', 'GET');
  }
}

export default DBaaSClient;
