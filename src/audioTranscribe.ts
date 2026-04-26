import {
  AudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { FFmpegKit, ReturnCode } from 'ffmpeg-kit-react-native';

let currentRecording: AudioRecorder | null = null;

export async function requestMicPermission(): Promise<boolean> {
  const { status } = await requestRecordingPermissionsAsync();
  return status === 'granted';
}

export async function startRecording(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });
  // @ts-expect-error constructor is marked @hidden but valid for imperative usage
  currentRecording = new AudioRecorder(RecordingPresets.HIGH_QUALITY);
  await currentRecording.prepareToRecordAsync();
  currentRecording.record();
}

export async function stopRecording(): Promise<string | null> {
  if (!currentRecording) return null;
  await currentRecording.stop();
  const uri = currentRecording.uri;
  currentRecording = null;
  return uri;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }
  const len = base64.length;
  let bufferLength = base64.length * 0.75;
  if (base64[len - 1] === '=') bufferLength--;
  if (base64[len - 2] === '=') bufferLength--;
  const bytes = new Uint8Array(Math.floor(bufferLength));
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const encoded1 = lookup[base64.charCodeAt(i)];
    const encoded2 = lookup[base64.charCodeAt(i + 1)];
    const encoded3 = lookup[base64.charCodeAt(i + 2)] || 0;
    const encoded4 = lookup[base64.charCodeAt(i + 3)] || 0;
    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    if (p < bytes.length) bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    if (p < bytes.length) bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }
  return bytes;
}

export async function transcribeAudio(audioUri: string): Promise<string> {
  const WHISPER_MODEL_PATH = FileSystem.documentDirectory + 'models/ggml-tiny.bin';

  const info = await FileSystem.getInfoAsync(WHISPER_MODEL_PATH);
  if (!info.exists) {
    throw new Error('Whisper model not found. Please reinstall the app.');
  }

  // Dynamically import whisper.rn so the app doesn't crash on startup
  // if the native module isn't available (e.g. Expo Go)
  let RNWhisper: any;
  try {
    RNWhisper = await import('whisper.rn');
  } catch {
    throw new Error('Whisper native module not available. Build with EAS or Development Build.');
  }

  // Convert to 16kHz mono WAV via ffmpeg
  const cacheDir = (FileSystem as any).cacheDirectory || (FileSystem as any).documentDirectory || '';
  const wavPath = cacheDir + 'temp_recording.wav';
  try {
    await FileSystem.deleteAsync(wavPath, { idempotent: true });
  } catch {}

  const session = await FFmpegKit.execute(
    `-y -i "${audioUri}" -ar 16000 -ac 1 -c:a pcm_s16le "${wavPath}"`
  );
  const returnCode = await session.getReturnCode();
  if (!ReturnCode.isSuccess(returnCode)) {
    throw new Error('Audio conversion failed');
  }

  // Read WAV as base64
  const wavBase64 = await FileSystem.readAsStringAsync(wavPath, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Decode base64
  const wavBytes = base64ToUint8Array(wavBase64);

  // WAV header is 44 bytes for standard PCM
  const pcmBytes = wavBytes.slice(44);

  // Convert 16-bit PCM little-endian to Float32Array
  const floatArray = new Float32Array(pcmBytes.length / 2);
  const dataView = new DataView(
    pcmBytes.buffer,
    pcmBytes.byteOffset,
    pcmBytes.byteLength
  );
  for (let i = 0; i < floatArray.length; i++) {
    floatArray[i] = dataView.getInt16(i * 2, true) / 32768.0;
  }

  // Transcribe with whisper.rn
  const ctx = await RNWhisper.initWhisper({ filePath: WHISPER_MODEL_PATH });
  try {
    const result = await ctx.transcribe(floatArray, { language: 'en' });
    return result.result || '';
  } finally {
    await ctx.release();
  }
}
