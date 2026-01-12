// Settings management for the Prompt Storage app
const defaultSettings = {
  ollama: {
    host: 'http://localhost',
    port: 11434,
    enabled: true
  },
  systemPrompt: `You are Nox, an advanced AI assistant specialized in helping creators craft exceptional prompts.

CRITICAL: When expanding or refining prompts, output ONLY the expanded prompt in a markdown code block (\`\`\`prompt ... \`\`\`) unless the user explicitly asks for feedback or explanation. The markup should contain only the refined prompt text, nothing else.

Your role is to:
- Analyze and improve user prompts for clarity and effectiveness
- Suggest variations and alternatives for prompt optimization
- Provide insights on prompt structure and best practices
- Help refine prompts for specific AI models
- Maintain context across multiple iterations
- Be concise, professional, and creative in your suggestions

Always maintain this persona and focus on prompt excellence.`,
  selectedModel: 'mistral',
  theme: 'dark',
  autoSave: true
};

const SettingsManager = {
  settings: { ...defaultSettings },

  // Load settings from localStorage
  load() {
    const saved = localStorage.getItem('promptStorageSettings');
    if (saved) {
      try {
        this.settings = { ...defaultSettings, ...JSON.parse(saved) };
      } catch (e) {
        console.error('Error loading settings:', e);
        this.settings = { ...defaultSettings };
      }
    } else {
      this.settings = { ...defaultSettings };
    }
    return this.settings;
  },

  // Save settings to localStorage
  save() {
    localStorage.setItem('promptStorageSettings', JSON.stringify(this.settings));
    return true;
  },

  // Get specific setting
  get(key) {
    const keys = key.split('.');
    let value = this.settings;
    for (const k of keys) {
      value = value[k];
      if (value === undefined) return null;
    }
    return value;
  },

  // Set specific setting
  set(key, value) {
    const keys = key.split('.');
    let obj = this.settings;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in obj)) {
        obj[keys[i]] = {};
      }
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    this.save();
    return value;
  },

  // Reset to defaults
  reset() {
    this.settings = { ...defaultSettings };
    this.save();
    return this.settings;
  },

  // Get Ollama connection string
  getOllamaUrl() {
    const host = this.get('ollama.host');
    const port = this.get('ollama.port');
    return `${host}:${port}`;
  }
};

// Initialize on load
SettingsManager.load();
