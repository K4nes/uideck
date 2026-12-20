import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

const webEnvLocal = resolve(process.cwd(), 'apps/web/.env.local');
if (existsSync(webEnvLocal)) {
  process.loadEnvFile(webEnvLocal);
}

const magpie = createOpenAICompatible({
  name: 'magpie',
  baseURL: process.env.MAGPIE_BASE_URL ?? 'http://127.0.0.1:3425/v1',
  apiKey: process.env.MAGPIE_API_KEY ?? 'magpie',
  supportsStructuredOutputs: true,
});

export default {
  agents: {
    default: {
      model: magpie.chatModel(
        process.env.MAGPIE_MODEL ?? 'river/deepseek-ai/DeepSeek-V4.1-Flash-1214',
      ),
      providerOptions: {
        magpie: { reasoningEffort: 'high' },
      },
      system: 'You are a thorough QA agent. Verify every outcome.',
    },
  },
  targets: [{
    engine: web(),
    app: {
      url: process.env.APP_URL ?? 'http://localhost:3000',
      command: {
        executable: 'pnpm',
        args: ['dev'],
        reuseExisting: true,
        startupTimeout: 120_000,
        log: '.e2e/logs/app.log',
      },
    },
  }],
} satisfies E2EConfig;
