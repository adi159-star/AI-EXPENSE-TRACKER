import * as googleProvider from './providers/google.js';
import * as localProvider from './providers/local.js';

const providers = {
  google: googleProvider,
  local: localProvider,
};

function getConfiguredProvider() {
  const requested = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  if (requested && providers[requested]) {
    if (requested === 'google' && !process.env.GOOGLE_API_KEY) {
      return 'local';
    }
    return requested;
  }

  return process.env.GOOGLE_API_KEY ? 'google' : 'local';
}

export function getActiveProviderName() {
  return getConfiguredProvider();
}

export async function generateAIResponse(payload) {
  const providerName = getConfiguredProvider();
  const provider = providers[providerName];
  return provider.generateResponse(payload);
}
