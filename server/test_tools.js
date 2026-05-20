
import { chatOrchestrator } from './src/chatbot/orchestrator.js';

// Accessing allTools is hard because it's not exported.
// But we can check if it's handled.

async function testToolExistence() {
  // Mock logger
  const logger = { log: () => {} };
  
  // We can't easily check allTools directly, but we can try to call handleMessage
  // with a message that SHOULD trigger a tool, and see if it goes to AI.
  
  // Actually, I'll just check if additionalTools is exported correctly.
}

import { additionalTools } from './src/chatbot/additionalTools.js';
console.log('additionalTools keys:', Object.keys(additionalTools));
