
import { intentRouter } from './src/chatbot/intentRouter.js';

const testCases = [
  'checkout',
  'i want to checkout',
  'ready to checkout',
  'proceed to checkout',
  'checkout now'
];

console.log('Testing Intent Classification:');
testCases.forEach(text => {
  const result = intentRouter.classify(text);
  console.log(`"${text}" => intent: ${result.intent}, confidence: ${result.confidence}`);
});
