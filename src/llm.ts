import * as FileSystem from 'expo-file-system/legacy';

let currentContext: any = null;
let currentModelPath: string | null = null;

const STOP_WORDS = [
  '</s>',
  '<|end|>',
  '<|eot_id|>',
  '<|end_of_text|>',
  '<|EOT|>',
  '<|END_OF_TURN_TOKEN|>',
  '<|end_of_turn|>',
  '<|endoftext|>',
  '<|im_end|>',
];

export async function loadModel(modelPath: string): Promise<void> {
  if (currentContext && currentModelPath === modelPath) return;
  await unloadModel();

  const info = await FileSystem.getInfoAsync(modelPath);
  if (!info.exists) {
    throw new Error('Model file not found. Please download it first.');
  }

  let module: any;
  try {
    module = await import('llama.rn');
  } catch {
    throw new Error(
      'LLM native module is not available. Please use a Development Build (EAS Build or expo prebuild).'
    );
  }
  if (!module?.initLlama) {
    throw new Error(
      'LLM native module failed to load. Please rebuild the app with native modules included.'
    );
  }
  try {
    currentContext = await module.initLlama({
      model: modelPath,
      use_mlock: true,
      n_ctx: 4096,
      n_gpu_layers: 99,
    });
  } catch {
    throw new Error(
      'Failed to initialize model. Please use a Development Build, or the model file may be corrupt.'
    );
  }
  currentModelPath = modelPath;
}

export async function unloadModel(): Promise<void> {
  if (currentContext) {
    await currentContext.release();
    currentContext = null;
    currentModelPath = null;
  }
}

export function isModelLoaded(): boolean {
  return currentContext !== null;
}

export async function sendMessage(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  onToken: (token: string) => void,
  options?: { maxTokens?: number }
): Promise<string> {
  if (!currentContext) {
    throw new Error('No model loaded. Please download and select a model first.');
  }

  const result = await currentContext.completion(
    {
      messages,
      n_predict: options?.maxTokens ?? 512,
      stop: STOP_WORDS,
      temperature: 0.7,
    },
    (data: { token: string }) => {
      onToken(data.token);
    }
  );

  return result.text ?? '';
}
