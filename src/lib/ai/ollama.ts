import { v4 as uuidv4 } from 'uuid';

// Types
export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details?: {
    format: string;
    family: string;
    families: string[];
    parameter_size: string;
    quantization_level: string;
  };
}

export interface OllamaModelList {
  models: OllamaModel[];
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: string[]; // base64 encoded images
}

export interface ChatOptions {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  num_predict?: number;
  stop?: string[];
}

export interface ChatResponse {
  model: string;
  created_at: string;
  message: ChatMessage;
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface GenerateOptions {
  model: string;
  prompt: string;
  stream?: boolean;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  num_predict?: number;
  stop?: string[];
  system?: string;
  template?: string;
  context?: number[];
}

export interface GenerateResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  eval_count?: number;
  eval_duration?: number;
  context?: number[];
}

export interface OllamaConfig {
  baseUrl: string;
  timeout?: number;
}

class OllamaClient {
  private baseUrl: string;
  private timeout: number;

  constructor(config: OllamaConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.timeout = config.timeout || 120000; // 2 minutes default
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${this.baseUrl}/api/tags`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return { success: true };
      }

      return {
        success: false,
        error: `Server responded with ${response.status}: ${response.statusText}`
      };
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return { success: false, error: 'Connection timeout' };
        }
        return { success: false, error: error.message };
      }
      return { success: false, error: 'Unknown error' };
    }
  }

  // List available models
  async listModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Failed to list models: ${response.statusText}`);
      }

      const data: OllamaModelList = await response.json();
      return data.models || [];
    } catch (error) {
      console.error('Error listing models:', error);
      throw error;
    }
  }

  // Chat completion (non-streaming)
  async chat(options: ChatOptions): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Chat failed: ${error}`);
    }

    return response.json();
  }

  // Chat completion (streaming)
  async *chatStream(options: ChatOptions): AsyncGenerator<ChatResponse, void, unknown> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...options, stream: true }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Chat stream failed: ${error}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('No response body');
    }

    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const chunk: ChatResponse = JSON.parse(line);
            yield chunk;
            if (chunk.done) return;
          } catch (e) {
            console.warn('Failed to parse stream chunk:', line);
          }
        }
      }
    }

    // Handle any remaining buffer
    if (buffer.trim()) {
      try {
        const chunk: ChatResponse = JSON.parse(buffer);
        yield chunk;
      } catch (e) {
        console.warn('Failed to parse final stream chunk:', buffer);
      }
    }
  }

  // Generate completion (non-streaming)
  async generate(options: GenerateOptions): Promise<GenerateResponse> {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Generate failed: ${error}`);
    }

    return response.json();
  }

  // Generate completion (streaming)
  async *generateStream(options: GenerateOptions): AsyncGenerator<GenerateResponse, void, unknown> {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...options, stream: true }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Generate stream failed: ${error}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('No response body');
    }

    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const chunk: GenerateResponse = JSON.parse(line);
            yield chunk;
            if (chunk.done) return;
          } catch (e) {
            console.warn('Failed to parse stream chunk:', line);
          }
        }
      }
    }

    if (buffer.trim()) {
      try {
        const chunk: GenerateResponse = JSON.parse(buffer);
        yield chunk;
      } catch (e) {
        console.warn('Failed to parse final stream chunk:', buffer);
      }
    }
  }

  // Pull a model
  async pullModel(name: string): Promise<AsyncGenerator<{ status: string; digest?: string; completed?: number; total?: number }>> {
    const response = await fetch(`${this.baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, stream: true }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Pull failed: ${error}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('No response body');
    }

    let buffer = '';

    return (async function* () {
      while (true) {
        const { done, value } = await reader!.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              yield JSON.parse(line);
            } catch (e) {
              console.warn('Failed to parse pull chunk:', line);
            }
          }
        }
      }

      if (buffer.trim()) {
        try {
          yield JSON.parse(buffer);
        } catch (e) {
          console.warn('Failed to parse final pull chunk:', buffer);
        }
      }
    })();
  }

  // Delete a model
  async deleteModel(name: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Delete failed: ${error}`);
    }
  }

  // Get model info
  async showModelInfo(name: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Show model info failed: ${error}`);
    }

    return response.json();
  }

  // Embeddings
  async embeddings(model: string, prompt: string): Promise<number[]> {
    const response = await fetch(`${this.baseUrl}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Embeddings failed: ${error}`);
    }

    const data = await response.json();
    return data.embedding;
  }
}

// Singleton instance
let clientInstance: OllamaClient | null = null;

export function getOllamaClient(config?: OllamaConfig): OllamaClient {
  if (!clientInstance && config) {
    clientInstance = new OllamaClient(config);
  } else if (!clientInstance) {
    // Default to localhost
    clientInstance = new OllamaClient({ baseUrl: 'http://localhost:11434' });
  } else if (config) {
    // Update config if provided
    clientInstance = new OllamaClient(config);
  }
  return clientInstance;
}

export function resetOllamaClient(): void {
  clientInstance = null;
}