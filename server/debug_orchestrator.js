
import { chatOrchestrator } from './src/chatbot/orchestrator.js';
import { actionLogger } from './src/chatbot/logger.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function debugOrchestrator() {
  console.log('Debugging Orchestrator intent detection...');
  
  const mockUser = {
    _id: new mongoose.Types.ObjectId(),
    role: 'USER'
  };

  const message = 'checkout';
  console.log(`Sending message: "${message}"`);
  
  // We can't actually run the full thing easily because of DB dependencies,
  // but we can at least see if it gets past intent classification.
  try {
    const response = await chatOrchestrator.handleMessage(message, mockUser, actionLogger);
    console.log('Response type:', response.type);
    console.log('Response success:', response.success);
    if (response.error) console.log('Response error:', response.error);
  } catch (err) {
    console.error('Error during test:', err);
  }
}

debugOrchestrator();
