// Ollama API integration
const OllamaAPI = {
  // Get list of available models
  async getModels() {
    try {
      const url = `${SettingsManager.getOllamaUrl()}/api/tags`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Ollama connection failed: ${response.status}`);
      }

      const data = await response.json();
      return data.models || [];
    } catch (error) {
      console.error('Error fetching Ollama models:', error);
      return [];
    }
  },

  // Check if Ollama is running
  async isRunning() {
    try {
      const url = `${SettingsManager.getOllamaUrl()}/api/tags`;
      const response = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(3000) // 3 second timeout
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },

  // Send message to Ollama and stream response
  async sendMessage(message, model, systemPrompt = '') {
    try {
      const url = `${SettingsManager.getOllamaUrl()}/api/generate`;
      
      // Combine hidden system prompt with user-defined system prompt
      const noxSystemPrompt = SettingsManager.get('systemPrompt');
      const fullSystemPrompt = `${noxSystemPrompt}\n\n${systemPrompt}`.trim();

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          prompt: message,
          system: fullSystemPrompt,
          stream: true,
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
      }

      // Return readable stream for streaming responses
      return response.body.getReader();
    } catch (error) {
      console.error('Error sending message to Ollama:', error);
      throw error;
    }
  },

  // Parse streaming response
  async* streamResponse(reader, decoder) {
    let buffer = '';
    
    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Process all complete lines
        for (let i = 0; i < lines.length - 1; i++) {
          if (lines[i].trim()) {
            try {
              const json = JSON.parse(lines[i]);
              if (json.response) {
                yield json.response;
              }
            } catch (e) {
              console.error('Error parsing Ollama response:', e);
            }
          }
        }
        
        // Keep incomplete line in buffer
        buffer = lines[lines.length - 1];
      }
      
      // Process any remaining data
      if (buffer.trim()) {
        try {
          const json = JSON.parse(buffer);
          if (json.response) {
            yield json.response;
          }
        } catch (e) {
          console.error('Error parsing final Ollama response:', e);
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
};
