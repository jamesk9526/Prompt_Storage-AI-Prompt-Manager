// Data structure
const appState = {
  prompts: [],
  categories: [],
  templates: [],
  currentPromptId: null,
  selectedCategory: null,
  selectedTags: [],
  searchQuery: '',
  unsavedChanges: false,
  chatHistory: [],
  selectedModel: '',
  ollamaConnected: false
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  setupWindowControls();
  setupChatUI();
  setupSettingsUI();
  renderCategoryList();
  renderPromptsList();
  renderFavoritesList();
  initializeChat();
});

// Window controls
function setupWindowControls() {
  document.getElementById('minimizeBtn').addEventListener('click', () => {
    window.electronAPI.minimize();
  });

  document.getElementById('maximizeBtn').addEventListener('click', () => {
    window.electronAPI.maximize();
  });

  document.getElementById('closeBtn').addEventListener('click', () => {
    window.electronAPI.close();
  });
}

// Load data from localStorage
function loadData() {
  const saved = localStorage.getItem('promptsAppData');
  if (saved) {
    const data = JSON.parse(saved);
    appState.prompts = data.prompts || [];
    appState.categories = data.categories || [];
    appState.templates = data.templates || [];
  }
}

// Save data to localStorage
function saveData() {
  localStorage.setItem('promptsAppData', JSON.stringify({
    prompts: appState.prompts,
    categories: appState.categories,
    templates: appState.templates
  }));
}

// Setup event listeners
function setupEventListeners() {
  // New prompt button
  document.getElementById('newPromptBtn').addEventListener('click', createNewPrompt);

  // Back button
  document.getElementById('backBtn').addEventListener('click', backToList);

  // Save prompt
  document.getElementById('savePromptBtn').addEventListener('click', saveCurrentPrompt);

  // Delete prompt
  document.getElementById('deletePromptBtn').addEventListener('click', deleteCurrentPrompt);

  // Favorite button
  document.getElementById('favoriteBtn').addEventListener('click', toggleFavorite);

  // Copy prompt
  document.getElementById('copyPromptBtn').addEventListener('click', copyPromptToClipboard);

  // Send to Nox
  document.getElementById('sendToNoxBtn').addEventListener('click', sendPromptToNox);

  // Search
  document.getElementById('searchInput').addEventListener('input', (e) => {
    appState.searchQuery = e.target.value.toLowerCase();
    renderPromptsList();
  });

  // Add category button
  document.getElementById('addCategoryBtn').addEventListener('click', openCategoryModal);

  // Category modal
  document.getElementById('saveCategoryBtn').addEventListener('click', addCategory);
  document.getElementById('cancelCategoryBtn').addEventListener('click', closeCategoryModal);

  // Add tag button
  document.getElementById('addTagBtn').addEventListener('click', addTagFromInput);

  // Tag input enter key
  document.getElementById('tagInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addTagFromInput();
    }
  });

  // Prompt title and content auto-save
  document.getElementById('promptTitle').addEventListener('change', saveCurrentPrompt);
  document.getElementById('promptContent').addEventListener('change', saveCurrentPrompt);
  document.getElementById('promptNotes').addEventListener('change', saveCurrentPrompt);
  document.getElementById('promptCategory').addEventListener('change', saveCurrentPrompt);
}

// Create new prompt
function createNewPrompt() {
  const newPrompt = {
    id: Date.now().toString(),
    title: 'Untitled Prompt',
    content: '',
    notes: '',
    category: '',
    tags: [],
    isFavorite: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  appState.prompts.unshift(newPrompt);
  appState.currentPromptId = newPrompt.id;
  saveData();
  showDetailView();
  renderPromptForm();
}

// Show list view
function backToList() {
  appState.currentPromptId = null;
  document.getElementById('listView').style.display = 'flex';
  document.getElementById('detailView').style.display = 'none';
  appState.selectedTags = [];
  renderPromptsList();
  renderFavoritesList();
}

// Show detail view
function showDetailView() {
  document.getElementById('listView').style.display = 'none';
  document.getElementById('detailView').style.display = 'flex';
  renderPromptForm();
  renderCategoryDropdown();
}

// Update character count
function updateCharCount() {
  const content = document.getElementById('promptContent').value;
  const count = content.length;
  document.getElementById('charCount').textContent = `${count.toLocaleString()} characters`;
}

// Render prompt form
function renderPromptForm() {
  if (!appState.currentPromptId) return;

  const prompt = appState.prompts.find(p => p.id === appState.currentPromptId);
  if (!prompt) return;

  document.getElementById('promptTitle').value = prompt.title;
  document.getElementById('promptContent').value = prompt.content;
  document.getElementById('promptNotes').value = prompt.notes;
  document.getElementById('promptCategory').value = prompt.category || '';
  document.getElementById('tagInput').value = '';
  
  // Update favorite button state
  const favBtn = document.getElementById('favoriteBtn');
  if (prompt.isFavorite) {
    favBtn.classList.add('active');
  } else {
    favBtn.classList.remove('active');
  }

  appState.selectedTags = [...prompt.tags];
  renderSelectedTags();
  updateCharCount();
}

// Render selected tags
function renderSelectedTags() {
  const container = document.getElementById('selectedTags');
  container.innerHTML = appState.selectedTags.map(tag => `
    <div class="selected-tag">
      ${tag}
      <button class="remove-tag" data-tag="${tag}">×</button>
    </div>
  `).join('');

  container.querySelectorAll('.remove-tag').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tag = e.target.dataset.tag;
      appState.selectedTags = appState.selectedTags.filter(t => t !== tag);
      renderSelectedTags();
    });
  });
}

// Add tag from input
function addTagFromInput() {
  const input = document.getElementById('tagInput');
  const tags = input.value.split(',').map(t => t.trim()).filter(t => t);
  
  tags.forEach(tag => {
    if (!appState.selectedTags.includes(tag)) {
      appState.selectedTags.push(tag);
    }
  });

  input.value = '';
  renderSelectedTags();
}

// Toggle favorite
function toggleFavorite() {
  if (!appState.currentPromptId) return;

  const prompt = appState.prompts.find(p => p.id === appState.currentPromptId);
  if (!prompt) return;

  prompt.isFavorite = !prompt.isFavorite;
  saveData();
  renderPromptForm();
  renderFavoritesList();
  renderPromptsList();
  showAutoSaveIndicator();
}

// Copy prompt to clipboard
function copyPromptToClipboard() {
  const content = document.getElementById('promptContent').value;
  if (!content) {
    alert('No content to copy');
    return;
  }

  navigator.clipboard.writeText(content).then(() => {
    const btn = document.getElementById('copyPromptBtn');
    const originalText = btn.textContent;
    btn.textContent = '✓ Copied!';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 2000);
  });
}

// Send prompt to Nox for refinement
function sendPromptToNox() {
  const content = document.getElementById('promptContent').value.trim();
  if (!content) {
    alert('No prompt content to send');
    return;
  }

  // Open chat if closed
  const chatContent = document.getElementById('chatDockContent');
  if (chatContent.style.display === 'none') {
    chatContent.style.display = 'flex';
    document.getElementById('chatToggleBtn').classList.add('expanded');
  }

  // Fill chat input with prompt and instruction
  const chatInput = document.getElementById('chatInput');
  chatInput.value = `Please review and improve this prompt:\n\n${content}`;
  updateTokenCount();
  chatInput.focus();
  
  // Scroll chat into view
  document.getElementById('chatDock').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Save current prompt
function saveCurrentPrompt() {
  if (!appState.currentPromptId) return;

  const prompt = appState.prompts.find(p => p.id === appState.currentPromptId);
  if (!prompt) return;

  prompt.title = document.getElementById('promptTitle').value || 'Untitled Prompt';
  prompt.content = document.getElementById('promptContent').value;
  prompt.notes = document.getElementById('promptNotes').value;
  prompt.category = document.getElementById('promptCategory').value;
  prompt.tags = appState.selectedTags;
  prompt.updatedAt = new Date().toISOString();

  saveData();
  renderPromptsList();
  showAutoSaveIndicator();
}

// Delete current prompt
function deleteCurrentPrompt() {
  if (!appState.currentPromptId) return;

  if (confirm('Are you sure you want to delete this prompt?')) {
    appState.prompts = appState.prompts.filter(p => p.id !== appState.currentPromptId);
    saveData();
    backToList();
  }
}

// Show auto-save indicator
function showAutoSaveIndicator() {
  const indicator = document.getElementById('autoSaveIndicator');
  indicator.classList.add('visible');
  indicator.textContent = '✓ Saving...';
  
  setTimeout(() => {
    indicator.textContent = '✓ Saved';
  }, 300);

  setTimeout(() => {
    indicator.classList.remove('visible');
  }, 2000);
}

// Render favorites list
function renderFavoritesList() {
  const container = document.getElementById('favoriteList');
  const favorites = appState.prompts.filter(p => p.isFavorite).slice(0, 5);

  if (favorites.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = favorites.map(prompt => `
    <div class="category-item" data-id="${prompt.id}">
      <span>${escapeHtml(prompt.title.substring(0, 20))}</span>
    </div>
  `).join('');

  container.querySelectorAll('.category-item').forEach(item => {
    item.addEventListener('click', () => {
      appState.currentPromptId = item.dataset.id;
      showDetailView();
    });
  });
}

// Render category list
function renderCategoryList() {
  const container = document.getElementById('categoryList');
  
  if (appState.categories.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = appState.categories.map(cat => `
    <div class="category-item ${appState.selectedCategory === cat ? 'active' : ''}" data-category="${cat}">
      <span>${cat}</span>
      <button class="delete-btn" data-category="${cat}">×</button>
    </div>
  `).join('');

  container.querySelectorAll('.category-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (!e.target.classList.contains('delete-btn')) {
        appState.selectedCategory = appState.selectedCategory === item.dataset.category ? null : item.dataset.category;
        renderPromptsList();
        renderCategoryList();
      }
    });
  });

  container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cat = btn.dataset.category;
      appState.categories = appState.categories.filter(c => c !== cat);
      appState.prompts.forEach(p => {
        if (p.category === cat) p.category = '';
      });
      saveData();
      renderCategoryList();
      renderPromptsList();
    });
  });
}

// Render category dropdown
function renderCategoryDropdown() {
  const select = document.getElementById('promptCategory');
  select.innerHTML = '<option value="">No Category</option>' + 
    appState.categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
}

// Open category modal
function openCategoryModal() {
  document.getElementById('categoryModal').style.display = 'flex';
  document.getElementById('categoryInput').focus();
}

// Close category modal
function closeCategoryModal() {
  document.getElementById('categoryModal').style.display = 'none';
  document.getElementById('categoryInput').value = '';
}

// Add category
function addCategory() {
  const input = document.getElementById('categoryInput');
  const name = input.value.trim();

  if (name && !appState.categories.includes(name)) {
    appState.categories.push(name);
    appState.categories.sort();
    saveData();
    renderCategoryList();
    renderCategoryDropdown();
    closeCategoryModal();
  }
}

// Open template modal
function openTemplateModal() {
  document.getElementById('templateModal').style.display = 'flex';
  renderTemplateList();
}

// Close template modal
function closeTemplateModal() {
  document.getElementById('templateModal').style.display = 'none';
}

// Render template list
function renderTemplateList() {
  const container = document.getElementById('templateList');

  if (appState.templates.length === 0) {
    container.innerHTML = '<p style="color: var(--text-secondary);">No templates saved yet</p>';
    return;
  }

  container.innerHTML = appState.templates.map(template => `
    <div class="template-item">
      <div class="template-item-name">${escapeHtml(template.name)}</div>
      <div class="template-item-actions">
        <button class="use-template-btn" data-id="${template.id}">Use</button>
        <button class="delete-template-btn" data-id="${template.id}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.use-template-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const template = appState.templates.find(t => t.id === btn.dataset.id);
      if (template && appState.currentPromptId) {
        const prompt = appState.prompts.find(p => p.id === appState.currentPromptId);
        if (prompt) {
          prompt.content = template.content;
          prompt.tags = [...template.tags];
          prompt.category = template.category;
          renderPromptForm();
          saveCurrentPrompt();
          closeTemplateModal();
        }
      }
    });
  });

  container.querySelectorAll('.delete-template-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      appState.templates = appState.templates.filter(t => t.id !== btn.dataset.id);
      saveData();
      renderTemplateList();
    });
  });
}

// Save as template
function saveAsTemplate() {
  if (!appState.currentPromptId) {
    alert('Please select a prompt first');
    return;
  }

  const prompt = appState.prompts.find(p => p.id === appState.currentPromptId);
  if (!prompt || !prompt.content) {
    alert('Prompt must have content to save as template');
    return;
  }

  const templateName = prompt.title || 'Untitled Template';
  const template = {
    id: Date.now().toString(),
    name: templateName,
    content: prompt.content,
    tags: [...prompt.tags],
    category: prompt.category
  };

  appState.templates.push(template);
  saveData();
  
  alert(`Template "${templateName}" saved!`);
}

// Export data
function exportData() {
  const data = {
    prompts: appState.prompts,
    categories: appState.categories,
    templates: appState.templates,
    exportDate: new Date().toISOString()
  };

  const dataStr = JSON.stringify(data, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `prompts-backup-${new Date().toISOString().split('T')[0]}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// Import data
function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      
      if (confirm('This will merge imported data with existing prompts. Continue?')) {
        appState.prompts = [...appState.prompts, ...(data.prompts || [])];
        appState.categories = [...new Set([...appState.categories, ...(data.categories || [])])];
        appState.templates = [...appState.templates, ...(data.templates || [])];
        
        saveData();
        renderPromptsList();
        renderCategoryList();
        renderFavoritesList();
        
        alert('Data imported successfully!');
      }
    } catch (error) {
      alert('Error importing file: ' + error.message);
    }
  };

  reader.readAsText(file);
  event.target.value = '';
}

// Render prompts list
function renderPromptsList() {
  const container = document.getElementById('listView');
  
  let filtered = appState.prompts;

  // Filter by category
  if (appState.selectedCategory) {
    filtered = filtered.filter(p => p.category === appState.selectedCategory);
  }

  // Filter by search
  if (appState.searchQuery) {
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(appState.searchQuery) ||
      p.content.toLowerCase().includes(appState.searchQuery) ||
      p.tags.some(t => t.toLowerCase().includes(appState.searchQuery))
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>No prompts found.</p></div>';
    return;
  }

  container.innerHTML = filtered.map(prompt => `
    <div class="prompt-card" data-id="${prompt.id}">
      <div class="prompt-card-title">
        ${prompt.isFavorite ? '⭐ ' : ''}${escapeHtml(prompt.title)}
      </div>
      <div class="prompt-card-meta">
        ${prompt.category ? `<span>${escapeHtml(prompt.category)}</span>` : ''}
        <span>${new Date(prompt.updatedAt).toLocaleDateString()}</span>
      </div>
      <div class="prompt-card-preview">${escapeHtml(prompt.content || '(No content)')}</div>
      ${prompt.tags.length > 0 ? `
        <div class="prompt-card-tags">
          ${prompt.tags.map(tag => `<span class="tag-badge">${escapeHtml(tag)}</span>`).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');

  container.querySelectorAll('.prompt-card').forEach(card => {
    card.addEventListener('click', () => {
      appState.currentPromptId = card.dataset.id;
      showDetailView();
    });
  });
}

// Utility function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  const categoryModal = document.getElementById('categoryModal');
  const templateModal = document.getElementById('templateModal');
  
  if (e.target === categoryModal) {
    closeCategoryModal();
  }
  if (e.target === templateModal) {
    closeTemplateModal();
  }
});

// ===== CHAT FUNCTIONALITY =====

function setupChatUI() {
  const dockHeader = document.getElementById('chatDockHeader');
  const toggleBtn = document.getElementById('chatToggleBtn');
  const content = document.getElementById('chatDockContent');
  const sendBtn = document.getElementById('sendChatBtn');
  const chatInput = document.getElementById('chatInput');
  const clearBtn = document.getElementById('clearChatBtn');

  // Toggle chat expansion
  dockHeader.addEventListener('click', () => {
    const isExpanded = content.style.display !== 'none';
    content.style.display = isExpanded ? 'none' : 'flex';
    toggleBtn.classList.toggle('expanded');
  });

  // Send message
  sendBtn.addEventListener('click', () => {
    const message = chatInput.value.trim();
    if (message) {
      sendChatMessage(message);
      chatInput.value = '';
      updateTokenCount();
    }
  });

  // Enter to send
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const message = chatInput.value.trim();
      if (message) {
        sendChatMessage(message);
        chatInput.value = '';
        updateTokenCount();
      }
    }
  });

  // Auto-resize textarea
  chatInput.addEventListener('input', (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
    updateTokenCount();
  });

  // Clear chat
  clearBtn.addEventListener('click', () => {
    if (confirm('Clear chat history?')) {
      appState.chatHistory = [];
      saveChatHistory();
      renderChatMessages();
    }
  });

  // Quick action buttons
  document.querySelectorAll('.quick-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      handleQuickAction(action);
    });
  });
}

function updateTokenCount() {
  const input = document.getElementById('chatInput');
  const count = input.value.length;
  const tokenCount = document.getElementById('tokenCount');
  
  if (count === 0) {
    tokenCount.textContent = '0 chars';
  } else {
    const words = input.value.trim().split(/\s+/).length;
    tokenCount.textContent = `${count} chars • ~${words} words`;
  }
}

function handleQuickAction(action) {
  const chatInput = document.getElementById('chatInput');
  const currentText = chatInput.value.trim();
  
  if (!currentText) {
    alert('Please enter or paste a prompt first!');
    return;
  }

  let instruction = '';
  
  switch(action) {
    case 'expand':
      instruction = `Expand and enhance this prompt with more detail and context:\n\n${currentText}`;
      break;
    case 'shorten':
      instruction = `Make this prompt more concise while keeping its core meaning:\n\n${currentText}`;
      break;
    case 'clarify':
      instruction = `Clarify and add structure to this prompt:\n\n${currentText}`;
      break;
    case 'context':
      instruction = `Add more context and background information to this prompt:\n\n${currentText}`;
      break;
    case 'variations':
      instruction = `Generate 3 different variations of this prompt:\n\n${currentText}`;
      break;
    case 'optimize':
      instruction = `Optimize this prompt for better AI model performance:\n\n${currentText}`;
      break;
  }
  
  chatInput.value = instruction;
  updateTokenCount();
  chatInput.focus();
}

function setupSettingsUI() {
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const resetSettingsBtn = document.getElementById('resetSettingsBtn');
  const testOllamaBtn = document.getElementById('testOllamaBtn');
  const tabs = document.querySelectorAll('.settings-tab');

  // Open settings
  settingsBtn.addEventListener('click', () => {
    settingsModal.style.display = 'flex';
    loadSettingsUI();
  });

  // Close settings
  closeSettingsBtn.addEventListener('click', () => {
    settingsModal.style.display = 'none';
  });

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      
      // Update active tabs
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Update active content
      document.querySelectorAll('.settings-tab-content').forEach(content => {
        content.classList.remove('active');
      });
      document.getElementById(`${tabName}-tab`).classList.add('active');
    });
  });

  // Test Ollama connection
  testOllamaBtn.addEventListener('click', async () => {
    const testResult = document.getElementById('testResult');
    testResult.innerHTML = 'Testing...';
    
    const isRunning = await OllamaAPI.isRunning();
    if (isRunning) {
      testResult.innerHTML = '<span style="color: var(--success-color);">✓ Connected successfully!</span>';
    } else {
      testResult.innerHTML = '<span style="color: var(--danger-color);">✗ Failed to connect. Make sure Ollama is running.</span>';
    }
  });

  // Save settings
  saveSettingsBtn.addEventListener('click', () => {
    const host = document.getElementById('ollamaHost').value || 'http://localhost';
    const port = parseInt(document.getElementById('ollamaPort').value) || 11434;
    const customPrompt = document.getElementById('customSystemPrompt').value;

    SettingsManager.set('ollama.host', host);
    SettingsManager.set('ollama.port', port);
    SettingsManager.set('customSystemPrompt', customPrompt);

    settingsModal.style.display = 'none';
    initializeChat();
    alert('Settings saved!');
  });

  // Reset settings
  resetSettingsBtn.addEventListener('click', () => {
    if (confirm('Reset all settings to defaults?')) {
      SettingsManager.reset();
      loadSettingsUI();
    }
  });

  // Close when clicking outside
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
      settingsModal.style.display = 'none';
    }
  });
}

function loadSettingsUI() {
  const host = SettingsManager.get('ollama.host');
  const port = SettingsManager.get('ollama.port');
  const customPrompt = SettingsManager.get('customSystemPrompt') || '';
  const defaultPrompt = SettingsManager.get('systemPrompt');

  document.getElementById('ollamaHost').value = host;
  document.getElementById('ollamaPort').value = port;
  document.getElementById('customSystemPrompt').value = customPrompt;
  document.getElementById('defaultSystemPrompt').value = defaultPrompt;
}

async function initializeChat() {
  // Load chat history
  const saved = localStorage.getItem('chatHistory');
  if (saved) {
    try {
      appState.chatHistory = JSON.parse(saved);
    } catch (e) {
      appState.chatHistory = [];
    }
  }

  // Fetch available models
  const models = await OllamaAPI.getModels();
  const modelSelect = document.getElementById('modelSelect');
  const isConnected = models.length > 0;
  
  appState.ollamaConnected = isConnected;
  updateOllamaStatus();

  if (isConnected) {
    modelSelect.innerHTML = models.map(m => `<option value="${m.name}">${m.name}</option>`).join('');
    const savedModel = SettingsManager.get('selectedModel');
    if (savedModel) {
      modelSelect.value = savedModel;
    }
    appState.selectedModel = modelSelect.value;
  } else {
    modelSelect.innerHTML = '<option value="">No models found - check Ollama connection</option>';
  }

  modelSelect.addEventListener('change', (e) => {
    appState.selectedModel = e.target.value;
    SettingsManager.set('selectedModel', e.target.value);
  });

  renderChatMessages();
}

function updateOllamaStatus() {
  const statusEl = document.getElementById('ollamaStatus');
  if (appState.ollamaConnected) {
    statusEl.classList.remove('offline');
    statusEl.title = 'Ollama is connected';
  } else {
    statusEl.classList.add('offline');
    statusEl.title = 'Ollama is not connected - check settings';
  }
}

async function sendChatMessage(message) {
  if (!appState.selectedModel) {
    alert('Please select a model first');
    return;
  }

  // Add user message
  appState.chatHistory.push({
    role: 'user',
    content: message,
    timestamp: Date.now()
  });

  renderChatMessages();
  saveChatHistory();

  // Show typing indicator
  const messagesDiv = document.getElementById('chatMessages');
  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'chat-message assistant';
  loadingDiv.innerHTML = '<div class="chat-message-content"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>';
  messagesDiv.appendChild(loadingDiv);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;

  try {
    // Get system prompt
    const defaultPrompt = SettingsManager.get('systemPrompt');
    const customPrompt = SettingsManager.get('customSystemPrompt') || '';

    // Send to Ollama
    const reader = await OllamaAPI.sendMessage(message, appState.selectedModel, customPrompt);
    const decoder = new TextDecoder();
    
    let fullResponse = '';
    
    // Create response div for streaming
    loadingDiv.remove();
    const responseDiv = document.createElement('div');
    responseDiv.className = 'chat-message assistant';
    responseDiv.innerHTML = '<div class="chat-message-content"></div>';
    messagesDiv.appendChild(responseDiv);
    
    const contentDiv = responseDiv.querySelector('.chat-message-content');
    
    // Stream response with typing effect
    for await (const chunk of OllamaAPI.streamResponse(reader, decoder)) {
      fullResponse += chunk;
      
      // Process markdown for display
      let displayContent = escapeHtml(fullResponse);
      displayContent = processMarkdownCodeBlocks(displayContent);
      
      contentDiv.innerHTML = displayContent;
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
      
      // Add copy button listeners on each update
      contentDiv.querySelectorAll('.code-copy-btn').forEach(btn => {
        btn.onclick = (e) => {
          const code = e.target.dataset.code;
          navigator.clipboard.writeText(code).then(() => {
            const originalText = e.target.textContent;
            e.target.textContent = '✓ Copied!';
            setTimeout(() => {
              e.target.textContent = originalText;
            }, 2000);
          });
        };
      });
    }

    // Save assistant response
    appState.chatHistory.push({
      role: 'assistant',
      content: fullResponse,
      timestamp: Date.now()
    });

    saveChatHistory();
  } catch (error) {
    console.error('Chat error:', error);
    loadingDiv.innerHTML = `<div class="chat-message-content" style="color: var(--danger-color);">❌ Error: ${error.message}</div>`;
  }
}

function renderChatMessages() {
  const messagesDiv = document.getElementById('chatMessages');
  
  if (appState.chatHistory.length === 0) {
    messagesDiv.innerHTML = '<div style="color: var(--text-secondary); text-align: center; padding: 20px;">Start chatting with Nox!</div>';
    return;
  }

  messagesDiv.innerHTML = appState.chatHistory.map(msg => {
    let content = escapeHtml(msg.content);
    
    // Process markdown code blocks if assistant message
    if (msg.role === 'assistant') {
      content = processMarkdownCodeBlocks(content);
    }
    
    return `
      <div class="chat-message ${msg.role}">
        <div class="chat-message-content">${content}</div>
      </div>
    `;
  }).join('');

  // Auto scroll to bottom
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
  
  // Add copy button listeners
  messagesDiv.querySelectorAll('.code-copy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const code = e.target.dataset.code;
      navigator.clipboard.writeText(code).then(() => {
        const originalText = e.target.textContent;
        e.target.textContent = '✓ Copied!';
        setTimeout(() => {
          e.target.textContent = originalText;
        }, 2000);
      });
    });
  });
}

function processMarkdownCodeBlocks(text) {
  // Replace ```prompt ... ``` or ``` ... ``` with styled code blocks
  const codeBlockRegex = /```(?:prompt)?\n?([\s\S]*?)```/g;
  
  return text.replace(codeBlockRegex, (match, code) => {
    const escapedCode = code.trim();
    return `<div class="code-block-wrapper"><pre><code>${escapedCode}</code></pre><button class="code-copy-btn" data-code="${escapedCode.replace(/"/g, '&quot;')}">📋 Copy</button></div>`;
  });
}

function saveChatHistory() {
  localStorage.setItem('chatHistory', JSON.stringify(appState.chatHistory));
}
