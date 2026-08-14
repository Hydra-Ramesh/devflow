class ApiKeyManager {
  constructor(keysString) {
    this.keys = keysString ? keysString.split(',').map(k => k.trim()).filter(k => k) : [];
    this.currentIndex = 0;
    
    if (this.keys.length === 0) {
      console.warn('ApiKeyManager: No keys provided.');
    }
  }

  getNextKey() {
    if (this.keys.length === 0) return null;
    const key = this.keys[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
    return key;
  }

  async executeWithRotation(apiCallFunction) {
    if (this.keys.length === 0) {
      throw new Error('No API keys configured.');
    }

    let attempts = 0;
    const maxAttempts = this.keys.length;

    while (attempts < maxAttempts) {
      const currentKey = this.getNextKey();
      try {
        return await apiCallFunction(currentKey);
      } catch (error) {
        attempts++;
        
        const isRateLimit = 
          error.status === 429 || 
          (error.response && error.response.status === 429) || 
          (error.message && error.message.includes('429'));

        if (isRateLimit && attempts < maxAttempts) {
          console.warn(`Rate limit hit (429) for key ending in ${currentKey.slice(-4)}. Trying next key...`);
          continue;
        }
        
        throw error;
      }
    }
  }
}

export default ApiKeyManager;
