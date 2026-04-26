import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  AppState,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Download, Trash2, History, Settings, CheckCircle2, HardDrive, ChevronLeft, TriangleAlert, Pause, Play } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/theme';
import { useHistoryDrawer } from '@/src/HistoryDrawer';
import * as FileSystem from 'expo-file-system/legacy';
import {
  startDownload,
  pauseDownload,
  resetDownload,
  getStatus,
  subscribe,
  type DownloadState,
} from '@/src/downloadManager';

function sizeColor(bytes: number): string {
  const gb = bytes / 1e9;
  if (gb < 1.0) return '#22C55E';
  if (gb < 2.0) return '#EAB308';
  if (gb < 3.0) return '#F97316';
  return '#EF4444';
}

// ── Mobile LLM Model definitions ────────────────────────────────────────────────
const MODELS = [
  {
    id: 'llama-3.2-1b',
    name: 'Llama 3.2 1B Instruct',
    size: '0.8 GB',
    bytes: 800_000_000,
    desc: 'Meta\'s smallest Llama. Fast responses, good for basic chat and simple tasks.',
    warning: 'Small model — answers may be brief or simplistic.',
    requirements: '2 GB RAM · Basic phone OK',
    recommended: true,
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    filename: 'Llama-3.2-1B-Instruct-Q4_K_M.gguf',
  },
  {
    id: 'gemma-2-2b',
    name: 'Gemma 2 2B Instruct',
    size: '1.6 GB',
    bytes: 1_600_000_000,
    desc: 'Google\'s lightweight model. Surprisingly capable reasoning for its size.',
    warning: 'Can struggle with complex multi-step reasoning.',
    requirements: '3 GB RAM · Mid-range phone',
    recommended: false,
    url: 'https://huggingface.co/bartowski/gemma-2-2b-it-GGUF/resolve/main/gemma-2-2b-it-Q4_K_M.gguf',
    filename: 'gemma-2-2b-it-Q4_K_M.gguf',
  },
  {
    id: 'qwen2.5-1.5b',
    name: 'Qwen2.5 1.5B Instruct',
    size: '1.1 GB',
    bytes: 1_100_000_000,
    desc: 'Alibaba\'s multilingual model. Strong in non-English languages and coding.',
    warning: 'English creative writing is weaker than larger models.',
    requirements: '2.5 GB RAM · Mid-range phone',
    recommended: false,
    url: 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf',
    filename: 'Qwen2.5-1.5B-Instruct-Q4_K_M.gguf',
  },
  {
    id: 'tinyllama-1.1b',
    name: 'TinyLlama 1.1B Chat',
    size: '0.7 GB',
    bytes: 700_000_000,
    desc: 'Extremely small and fast. Great for testing or very low-end devices.',
    warning: 'Very limited knowledge and reasoning. Expect short answers.',
    requirements: '1.5 GB RAM · Low-end phone OK',
    recommended: false,
    url: 'https://huggingface.co/TheBloke/TinyLlama-1.1B-Chat-v1.0-GGUF/resolve/main/tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf',
    filename: 'tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf',
  },
  {
    id: 'stablelm-1.6b',
    name: 'StableLM 2 Zephyr 1.6B',
    size: '1.0 GB',
    bytes: 1_000_000_000,
    desc: 'Stability AI chat model. Balanced size with decent conversational ability.',
    warning: 'May hallucinate facts more often than larger models.',
    requirements: '2.5 GB RAM · Mid-range phone',
    recommended: false,
    url: 'https://huggingface.co/TheBloke/stablelm-2-zephyr-1.6b-GGUF/resolve/main/stablelm-2-zephyr-1.6b.Q4_K_M.gguf',
    filename: 'stablelm-2-zephyr-1.6b.Q4_K_M.gguf',
  },
  {
    id: 'qwen2.5-3b',
    name: 'Qwen2.5 3B Instruct',
    size: '2.1 GB',
    bytes: 2_100_000_000,
    desc: 'Step up in reasoning. Better coding, math, and longer context handling.',
    warning: 'Large file — ensure you have enough free storage and RAM.',
    requirements: '4 GB RAM · Newer phone recommended',
    recommended: false,
    url: 'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q4_K_M.gguf',
    filename: 'Qwen2.5-3B-Instruct-Q4_K_M.gguf',
  },
  {
    id: 'llama-3.2-3b',
    name: 'Llama 3.2 3B Instruct',
    size: '2.0 GB',
    bytes: 2_000_000_000,
    desc: 'Meta\'s mid-size model. Significantly better reasoning and instruction following.',
    warning: 'Requires a modern phone with sufficient RAM.',
    requirements: '4 GB RAM · Modern phone',
    recommended: false,
    url: 'https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf',
    filename: 'Llama-3.2-3B-Instruct-Q4_K_M.gguf',
  },
  {
    id: 'phi-3-mini',
    name: 'Phi-3 Mini 3.8B Instruct',
    size: '2.3 GB',
    bytes: 2_300_000_000,
    desc: 'Microsoft\'s flagship small model. Excellent reasoning, math, and coding.',
    warning: 'Very large — may crash on devices with less than 4 GB RAM.',
    requirements: '5 GB RAM · Flagship / recent phone',
    recommended: true,
    url: 'https://huggingface.co/bartowski/Phi-3-mini-4k-instruct-GGUF/resolve/main/Phi-3-mini-4k-instruct-Q4_K_M.gguf',
    filename: 'Phi-3-mini-4k-instruct-Q4_K_M.gguf',
  },
  {
    id: 'phi-3.5-mini',
    name: 'Phi-3.5 Mini Instruct',
    size: '2.4 GB',
    bytes: 2_400_000_000,
    desc: 'Updated Phi-3 with better instruction following and multilingual support.',
    warning: 'Very large — ensure your device has 5+ GB free RAM.',
    requirements: '5 GB RAM · Flagship / recent phone',
    recommended: false,
    url: 'https://huggingface.co/bartowski/Phi-3.5-mini-instruct-GGUF/resolve/main/Phi-3.5-mini-instruct-Q4_K_M.gguf',
    filename: 'Phi-3.5-mini-instruct-Q4_K_M.gguf',
  },
  {
    id: 'gemma-2b-it',
    name: 'Gemma 2B IT',
    size: '1.4 GB',
    bytes: 1_400_000_000,
    desc: 'Google\'s first-generation small model. Reliable for general chat.',
    warning: 'Older model — newer Gemma 2 or Llama 3.2 are usually better.',
    requirements: '3 GB RAM · Mid-range phone',
    recommended: false,
    url: 'https://huggingface.co/bartowski/gemma-2b-it-GGUF/resolve/main/gemma-2b-it-Q4_K_M.gguf',
    filename: 'gemma-2b-it-Q4_K_M.gguf',
  },
];

interface ModelStatus {
  state: DownloadState;
  progress: number;
}

const modelDir = FileSystem.documentDirectory + 'models/';

async function ensureModelDir() {
  const info = await FileSystem.getInfoAsync(modelDir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(modelDir, { intermediates: true });
  }
}

export default function ModelsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openHistory } = useHistoryDrawer();

  const [status, setStatus] = useState<Record<string, ModelStatus>>(() =>
    Object.fromEntries(MODELS.map((m) => [m.id, { state: 'idle' as DownloadState, progress: 0 }])),
  );

  const [freeBytes, setFreeBytes] = useState<number | null>(null);
  const [totalBytes, setTotalBytes] = useState<number | null>(null);

  const refreshStorage = useCallback(async () => {
    try {
      const free = await FileSystem.getFreeDiskStorageAsync();
      setFreeBytes(free);
    } catch {}
    try {
      const total = await FileSystem.getTotalDiskCapacityAsync();
      if (total > 0) setTotalBytes(total);
    } catch {}
  }, []);

  useEffect(() => {
    refreshStorage();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') refreshStorage();
    });
    return () => sub.remove();
  }, [refreshStorage]);

  // Sync status with global download manager periodically
  useEffect(() => {
    const sync = () => {
      setStatus((prev) => {
        const next: Record<string, ModelStatus> = { ...prev };
        let changed = false;
        for (const m of MODELS) {
          const s = getStatus(m.id);
          if (s.state !== next[m.id]?.state || s.progress !== next[m.id]?.progress) {
            next[m.id] = s;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    };
    // initial sync + check existing files
    (async () => {
      for (const m of MODELS) {
        const info = await FileSystem.getInfoAsync(modelDir + m.filename);
        if (info.exists) {
          setStatus((s) => ({ ...s, [m.id]: { state: 'done', progress: 1 } }));
        }
      }
    })();
    const id = setInterval(sync, 500);
    const unsub = subscribe(sync);
    return () => {
      clearInterval(id);
      unsub();
    };
  }, []);

  const handleDownload = useCallback(
    async (model: (typeof MODELS)[number]) => {
      const s = getStatus(model.id);
      if (s.state === 'downloading' || s.state === 'done') return;

      try {
        await ensureModelDir();
        const dest = modelDir + model.filename;

        const info = await FileSystem.getInfoAsync(dest);
        if (info.exists) {
          setStatus((prev) => ({ ...prev, [model.id]: { state: 'done', progress: 1 } }));
          return;
        }

        const freeDiskInfo = await FileSystem.getFreeDiskStorageAsync();
        if (freeDiskInfo < model.bytes * 1.15) {
          Alert.alert(
            'Not Enough Space',
            `You need at least ${model.size} of free storage to download this model.`,
          );
          return;
        }

        await startDownload(model.id, model.url, dest, model.filename);
        refreshStorage();
      } catch {
        Alert.alert(
          'Download Failed',
          'Could not download the model. Check your internet connection and try again.',
          [
            {
              text: 'Retry',
              onPress: () => resetDownload(model.id),
            },
            { text: 'Cancel', style: 'cancel' },
          ],
        );
      }
    },
    [refreshStorage],
  );

  const handlePauseResume = useCallback(async (modelId: string) => {
    const s = getStatus(modelId);
    if (s.state === 'downloading') {
      await pauseDownload(modelId);
    } else if (s.state === 'paused') {
      const model = MODELS.find((m) => m.id === modelId);
      if (!model) return;
      await startDownload(model.id, model.url, modelDir + model.filename, model.filename);
    }
  }, []);

  const handleDelete = useCallback(
    (model: (typeof MODELS)[number]) => {
      Alert.alert(
        `Delete ${model.name}?`,
        'You can re-download it any time.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await FileSystem.deleteAsync(modelDir + model.filename, { idempotent: true });
                resetDownload(model.id);
                setStatus((s) => ({
                  ...s,
                  [model.id]: { state: 'idle', progress: 0 },
                }));
                refreshStorage();
              } catch {
                Alert.alert('Error', 'Could not delete the model file.');
              }
            },
          },
        ],
      );
    },
    [refreshStorage],
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: colors.headerButton }]}
          onPress={openHistory}
          activeOpacity={0.7}
          accessibilityLabel="History"
        >
          <History size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.text }]}>Models</Text>

        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: colors.headerButton }]}
          onPress={() => router.push('/settings')}
          activeOpacity={0.7}
          accessibilityLabel="Settings"
        >
          <Settings size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* ── Storage card ── */}
          {freeBytes !== null && (
            <View style={[styles.storageCard, { backgroundColor: colors.surface }]}>
              <View style={styles.storageRow}>
                <HardDrive size={16} color={colors.textSecondary} />
                <Text style={[styles.storageTitle, { color: colors.text }]}>Available Storage</Text>
                <Text style={[styles.storageValue, { color: colors.textMuted }]}>
                  {(freeBytes / 1e9).toFixed(1)} GB free
                </Text>
              </View>
              {totalBytes !== null && totalBytes > 0 && (
                <>
                  <View style={[styles.storageTrack, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.storageFill,
                        {
                          backgroundColor:
                            freeBytes / totalBytes < 0.1 ? '#EF4444' : colors.primary,
                          width: `${Math.round((1 - freeBytes / totalBytes) * 100)}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.storageNote, { color: colors.textMuted }]}>
                    {Math.round((1 - freeBytes / totalBytes) * 100)}% used
                    {'  ·  '}{(totalBytes / 1e9).toFixed(0)} GB total
                  </Text>
                </>
              )}
            </View>
          )}

          <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
            Download once, run forever — no internet needed.
          </Text>

          {MODELS.map((model) => {
            const ms = status[model.id];
            const isDownloading = ms.state === 'downloading';
            const isDone = ms.state === 'done';
            const sizeBarColor = sizeColor(model.bytes);
            const sizeRatio = Math.min(model.bytes / 3e9, 1); // max 3GB for bar scale

            return (
              <View
                key={model.id}
                style={[
                  styles.modelCard,
                  { backgroundColor: colors.surface },
                  isDone && { borderWidth: 1, borderColor: colors.primary },
                ]}
              >
                <View style={styles.modelInfo}>
                  <View style={styles.modelNameRow}>
                    <Text style={[styles.modelName, { color: colors.text }]}>
                      {model.name}
                    </Text>
                    {model.recommended && (
                      <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                        <Text
                          style={[styles.badgeText, { color: colors.primaryForeground }]}
                        >
                          Recommended
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.modelDesc, { color: colors.textMuted }]}>
                    {model.desc}
                  </Text>
                  <Text style={[styles.modelRequirements, { color: colors.textSecondary }]}>
                    {model.requirements}
                  </Text>

                  {/* Size indicator line */}
                  <View style={styles.sizeIndicatorRow}>
                    <Text style={[styles.sizeText, { color: sizeBarColor }]}>
                      {model.size}
                    </Text>
                    <View style={[styles.sizeTrack, { backgroundColor: colors.border }]}>
                      <View
                        style={[
                          styles.sizeFill,
                          {
                            backgroundColor: sizeBarColor,
                            width: `${Math.round(sizeRatio * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {isDownloading && (
                    <View
                      style={[styles.progressTrack, { backgroundColor: colors.border }]}
                    >
                      <View
                        style={[
                          styles.progressFill,
                          {
                            backgroundColor: colors.primary,
                            width: `${Math.round(ms.progress * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  )}

                  {isDone && (
                    <View style={styles.warningRow}>
                      <TriangleAlert size={12} color={sizeBarColor} />
                      <Text style={[styles.warningText, { color: sizeBarColor }]}>
                        {model.warning}
                      </Text>
                    </View>
                  )}
                </View>

                {isDone ? (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
                    activeOpacity={0.75}
                    onPress={() => handleDelete(model)}
                    accessibilityLabel={`Delete ${model.name}`}
                  >
                    <Trash2 size={18} color="#EF4444" />
                  </TouchableOpacity>
                ) : isDownloading || ms.state === 'paused' ? (
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      { backgroundColor: colors.surfaceVariant },
                    ]}
                    activeOpacity={0.75}
                    onPress={() => handlePauseResume(model.id)}
                    accessibilityLabel={
                      ms.state === 'paused'
                        ? `Resume downloading ${model.name}`
                        : `Pause downloading ${model.name}`
                    }
                  >
                    {ms.state === 'paused' ? (
                      <Play size={18} color={colors.primary} />
                    ) : (
                      <Pause size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                    activeOpacity={0.75}
                    onPress={() => handleDownload(model)}
                    accessibilityLabel={`Download ${model.name}`}
                  >
                    <Download size={18} color={colors.primaryForeground} />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}

          <Text style={[styles.footnote, { color: colors.textMuted }]}>
            Models run entirely on-device. No data ever leaves your phone.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingTop: 8 },
  pageSubtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24 },
  modelCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 20,
    marginBottom: 12,
  },
  modelInfo: { flex: 1, marginRight: 16 },
  modelNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  modelName: { fontSize: 16, fontWeight: '600' },
  modelDesc: { fontSize: 13, marginBottom: 4, lineHeight: 18 },
  modelRequirements: { fontSize: 12, fontWeight: '500', marginBottom: 8 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  footnote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 8,
    paddingHorizontal: 16,
  },
  storageCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  storageTitle: { flex: 1, fontSize: 13, fontWeight: '600' },
  storageValue: { fontSize: 13, fontWeight: '500' },
  storageTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  storageFill: {
    height: 6,
    borderRadius: 3,
  },
  storageNote: { fontSize: 11 },
  sizeIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 4,
  },
  sizeText: {
    fontSize: 12,
    fontWeight: '700',
    width: 44,
  },
  sizeTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  sizeFill: {
    height: 4,
    borderRadius: 2,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
    lineHeight: 14,
  },
});
