import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from 'react-native';

import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Menu,
  Settings,
  Mic,
  ArrowUp,
  Sparkles,
  ChevronDown,
  Zap,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '@/src/theme';
import { useHistoryDrawer } from '@/src/HistoryDrawer';
import { saveEntry, makeTitle } from '@/src/historyStorage';
import { setLoadConversationCallback } from '@/src/conversationEvents';
import { ErrorModal } from '@/src/ErrorModal';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const SUGGESTIONS = [
  "What's the weather like today?",
  "What's trending on X (Twitter) right now?",
  "Summarize a document for me",
  "Help me write a polite email",
  "Got any movie recommendations?",
];

const MODEL_OPTIONS = [
  { id: 'llama-3.2-1b', label: 'Llama 3.2 1B', file: 'Llama-3.2-1B-Instruct-Q4_K_M.gguf' },
  { id: 'gemma-2-2b', label: 'Gemma 2 2B', file: 'gemma-2-2b-it-Q4_K_M.gguf' },
  { id: 'qwen2.5-1.5b', label: 'Qwen2.5 1.5B', file: 'Qwen2.5-1.5B-Instruct-Q4_K_M.gguf' },
  { id: 'tinyllama-1.1b', label: 'TinyLlama 1.1B', file: 'tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf' },
  { id: 'stablelm-1.6b', label: 'StableLM 1.6B', file: 'stablelm-2-zephyr-1.6b.Q4_K_M.gguf' },
  { id: 'qwen2.5-3b', label: 'Qwen2.5 3B', file: 'Qwen2.5-3B-Instruct-Q4_K_M.gguf' },
  { id: 'llama-3.2-3b', label: 'Llama 3.2 3B', file: 'Llama-3.2-3B-Instruct-Q4_K_M.gguf' },
  { id: 'phi-3-mini', label: 'Phi-3 Mini', file: 'Phi-3-mini-4k-instruct-Q4_K_M.gguf' },
  { id: 'phi-3.5-mini', label: 'Phi-3.5 Mini', file: 'Phi-3.5-mini-instruct-Q4_K_M.gguf' },
  { id: 'gemma-2b-it', label: 'Gemma 2B IT', file: 'gemma-2b-it-Q4_K_M.gguf' },
];

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openHistory } = useHistoryDrawer();
  const scrollRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [availableModels, setAvailableModels] = useState<typeof MODEL_OPTIONS>([]);
  const [selectedModel, setSelectedModel] = useState<{ id: string; label: string; file: string } | null>(null);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [errorModal, setErrorModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });
  const [conversationId, setConversationId] = useState<string | null>(null);

  const modelDir = FileSystem.documentDirectory + 'models/';

  // Parse saved history text back into messages
  const parseHistoryText = useCallback((text: string): Message[] => {
    const lines = text.split('\n\n');
    const result: Message[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('User: ')) {
        result.push({ id: 'h-' + i + '-u', role: 'user', text: line.slice(6) });
      } else if (line.startsWith('Oryn: ')) {
        result.push({ id: 'h-' + i + '-a', role: 'assistant', text: line.slice(6) });
      } else if (result.length > 0) {
        // Append to previous message if no prefix
        result[result.length - 1].text += '\n\n' + line;
      }
    }
    return result;
  }, []);

  // Listen for history item selection
  useEffect(() => {
    setLoadConversationCallback((entry) => {
      const msgs = parseHistoryText(entry.text);
      setMessages(msgs);
      setConversationId(entry.id);
      setModelDropdownOpen(false);
    });
    return () => setLoadConversationCallback(null);
  }, [parseHistoryText]);

  useEffect(() => {
    const scan = async () => {
      const downloaded: typeof MODEL_OPTIONS = [];
      for (const m of MODEL_OPTIONS) {
        const info = await FileSystem.getInfoAsync(modelDir + m.file);
        if (info.exists) downloaded.push(m);
      }
      setAvailableModels(downloaded);
      if (downloaded.length > 0) {
        setSelectedModel((prev) => {
          const stillAvailable = downloaded.find((d) => d.id === prev?.id);
          return stillAvailable ?? downloaded[0];
        });
      } else {
        setSelectedModel(null);
      }
    };
    scan();
    const interval = setInterval(scan, 3000);
    return () => clearInterval(interval);
  }, []);

  const hasMessages = messages.length > 0;

  useEffect(() => {
    if (hasMessages && scrollRef.current) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    }
  }, [messages, hasMessages]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
    };
    const assistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      text: '',
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setModelDropdownOpen(false);

    if (!selectedModel) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, text: 'Please download a model from the Models page first.' }
            : m
        )
      );
      return;
    }

    const modelPath = modelDir + selectedModel.file;
    let finalAssistantText = '';

    try {
      const { loadModel, sendMessage } = await import('@/src/llm');
      await loadModel(modelPath);
      const history = messages.slice(-6).map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.text,
      })) as Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;

      finalAssistantText = await sendMessage(
        [
          {
            role: 'system' as const,
            content: 'You are Oryn, a helpful offline AI assistant running on-device.',
          },
          ...history,
        ],
        (token) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: m.text + token } : m
            )
          );
        },
        { maxTokens: 512 }
      );
    } catch (err: any) {
      console.warn('LLM error:', err);
      finalAssistantText = '[Error: ' + (err?.message || 'Model failed') + ']';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, text: finalAssistantText }
            : m
        )
      );
    }

    // Save chat to history after response completes (even on error)
    const allText = messages
      .concat([userMsg, { id: assistantId, role: 'assistant', text: finalAssistantText || '' }])
      .map((msg) => (msg.role === 'user' ? 'User: ' : 'Oryn: ') + msg.text)
      .join('\n\n');
    const entryId = conversationId ?? assistantId;
    await saveEntry({
      id: entryId,
      title: makeTitle(conversationId ? allText.split('\n\n')[0].slice(6) : text),
      text: allText,
      date: new Date().toISOString(),
      wordCount: allText.split(/\s+/).length,
      durationSeconds: 0,
    });
    if (!conversationId) {
      setConversationId(entryId);
    }
  }, [input, messages, selectedModel, conversationId]);

  const handleSuggestionPress = useCallback(
    async (text: string) => {
      const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        text,
      };
      const assistantId = (Date.now() + 1).toString();
      const assistantMsg: Message = {
        id: assistantId,
        role: 'assistant',
        text: '',
      };
      setMessages((prev) => [...prev, userMsg, assistantMsg]);

      if (!selectedModel) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: 'Please download a model from the Models page first.' }
              : m
          )
        );
        return;
      }

      const modelPath = modelDir + selectedModel.file;
      try {
        const { loadModel, sendMessage } = await import('@/src/llm');
        await loadModel(modelPath);
        const history = messages.slice(-6).map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        })) as Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
        history.push({ role: 'user' as const, content: text });

        await sendMessage(
          [
            {
              role: 'system' as const,
              content: 'You are Oryn, a helpful offline AI assistant running on-device.',
            },
            ...history,
          ],
          (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, text: m.text + token } : m
              )
            );
          },
          { maxTokens: 512 }
        );
      } catch (err: any) {
        console.warn('LLM error:', err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: '[Error: ' + (err?.message || 'Model failed') + ']' }
              : m
          )
        );

        // Save error chat to history too
        const allText = messages
          .concat([userMsg, { ...assistantMsg, text: '[Error: ' + (err?.message || 'Model failed') + ']' }])
          .map((msg) => (msg.role === 'user' ? 'User: ' : 'Oryn: ') + msg.text)
          .join('\n\n');
        const entryId = conversationId ?? assistantId;
        await saveEntry({
          id: entryId,
          title: makeTitle(conversationId ? allText.split('\n\n')[0].slice(6) : text),
          text: allText,
          date: new Date().toISOString(),
          wordCount: allText.split(/\s+/).length,
          durationSeconds: 0,
        });
        if (!conversationId) {
          setConversationId(entryId);
        }
      }
    },
    [messages, selectedModel, conversationId]
  );

  const handleNewChat = useCallback(() => {
    setMessages([]);
    setInput('');
    setModelDropdownOpen(false);
    setConversationId(null);
  }, []);

  const toggleListening = useCallback(async () => {
    if (isListening) {
      try {
        const { stopRecording, transcribeAudio } = await import('@/src/audioTranscribe');
        const uri = await stopRecording();
        setIsListening(false);
        if (uri) {
          const transcript = await transcribeAudio(uri);
          if (transcript) {
            setInput((prev) => {
              const trimmed = prev.trim();
              return trimmed ? trimmed + ' ' + transcript : transcript;
            });
          }
        }
      } catch (e: any) {
        setErrorModal({ visible: true, title: 'Transcription Error', message: e?.message || 'Failed to transcribe' });
      }
      return;
    }

    try {
      const { startRecording } = await import('@/src/audioTranscribe');
      await startRecording();
      setIsListening(true);
    } catch (e: any) {
      setErrorModal({ visible: true, title: 'Recording Error', message: e?.message || 'Could not start recording' });
    }
  }, [isListening]);

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.userRow : styles.assistantRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            {
              backgroundColor: isUser ? colors.primary : colors.surfaceVariant,
            },
          ]}
        >
          <Text
            style={[
              styles.messageText,
              { color: isUser ? colors.primaryForeground : colors.text },
            ]}
          >
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: colors.headerButton }]}
          onPress={openHistory}
          activeOpacity={0.7}
        >
          <Menu size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        <View style={styles.titleRow}>
          <View
            style={[
              styles.brandDot,
              { backgroundColor: isDark ? '#F4A261' : '#E76F51' },
            ]}
          />
          <Text style={[styles.brandText, { color: colors.text }]}>Oryn</Text>
        </View>

        <TouchableOpacity
          style={[styles.headerBtn, { backgroundColor: colors.headerButton }]}
          onPress={() => router.push('/settings')}
          activeOpacity={0.7}
        >
          <Settings size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* ── Main Content ── */}
      <ErrorModal
        visible={errorModal.visible}
        title={errorModal.title}
        message={errorModal.message}
        onClose={() => setErrorModal({ visible: false, title: '', message: '' })}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {hasMessages ? (
          <FlatList
            ref={scrollRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: 12,
            }}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          />
        ) : (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.emptyContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Oryn icon */}
            <Image
              source={require('@/assets/images/oryn.png')}
              style={styles.orynLogo}
              resizeMode="contain"
            />

            <Text style={[styles.greeting, { color: colors.text }]}>
              Hey, Oryn is here!
            </Text>
            <Text style={[styles.subGreeting, { color: colors.textSecondary }]}>
              Let me help you find clarity in seconds.
            </Text>

            {/* No Model Setup Card */}
            {availableModels.length === 0 && (
              <View style={[styles.setupCard, { backgroundColor: colors.surface }]}>
                <Text style={[styles.setupTitle, { color: colors.text }]}>
                  You need an AI model
                </Text>
                <Text style={[styles.setupDesc, { color: colors.textMuted }]}>
                  Oryn runs entirely offline. Download a model to start chatting.{'\n'}
                  Smaller models work on most phones; larger models need more RAM.
                </Text>
                <TouchableOpacity
                  style={[styles.setupBtn, { backgroundColor: colors.primary }]}
                  onPress={() => router.push('/models')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.setupBtnText, { color: colors.primaryForeground }]}>
                    Download a Model
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Suggestions */}
            {availableModels.length > 0 && (
            <View style={styles.suggestionsSection}>
              <View style={styles.suggestionHeader}>
                <Sparkles size={14} color={colors.textMuted} />
                <Text style={[styles.suggestionLabel, { color: colors.textMuted }]}>
                  Ask me anything
                </Text>
              </View>
              {SUGGESTIONS.map((s, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                  onPress={() => handleSuggestionPress(s)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, { color: colors.textSecondary }]}>
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          </ScrollView>
        )}

        {/* ── Bottom Input + Toolbar ── */}
        <View style={[styles.bottomArea, { paddingBottom: Math.max(insets.bottom, 8) + 8 }]}>
          {/* Model dropdown overlay */}
          {modelDropdownOpen && (
            <View
              style={[
                styles.dropdown,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {availableModels.length === 0 && (
                <View style={styles.dropdownItem}>
                  <Text style={[styles.dropdownText, { color: colors.textMuted }]}>
                    No models downloaded
                  </Text>
                </View>
              )}
              {availableModels.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.dropdownItem,
                    selectedModel?.id === m.id && {
                      backgroundColor: colors.surfaceVariant,
                    },
                  ]}
                  onPress={() => {
                    setSelectedModel(m);
                    setModelDropdownOpen(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dropdownText, { color: colors.text }]}>
                    {m.label}
                  </Text>
                  {selectedModel?.id === m.id && (
                    <View
                      style={[
                        styles.activeDot,
                        { backgroundColor: colors.primary },
                      ]}
                    />
                  )}
                </TouchableOpacity>
              ))}
              {availableModels.length > 0 && availableModels.length < 3 && (
                <TouchableOpacity
                  style={[
                    styles.dropdownItem,
                    { borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                  onPress={() => {
                    setModelDropdownOpen(false);
                    router.push('/models');
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dropdownText, { color: colors.primary }]}>
                    + Add model
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Input bar */}
          <View
            style={[
              styles.inputBar,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Let's talk"
              placeholderTextColor={colors.textMuted}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={2000}
              returnKeyType="send"
              onSubmitEditing={handleSend}
              blurOnSubmit={false}
            />
            <View style={styles.inputActions}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.inputBtn}
                onPress={toggleListening}
              >
                <Mic
                  size={20}
                  color={isListening ? colors.primary : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: input.trim()
                      ? colors.primary
                      : colors.surfaceVariant,
                  },
                ]}
                onPress={handleSend}
                activeOpacity={0.8}
                disabled={!input.trim()}
              >
                <ArrowUp
                  size={18}
                  color={
                    input.trim()
                      ? colors.primaryForeground
                      : colors.textMuted
                  }
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Toolbar */}
          <View style={styles.toolbar}>
            <TouchableOpacity
              style={[styles.toolPill, { backgroundColor: colors.surfaceVariant }]}
              onPress={() => setModelDropdownOpen((v) => !v)}
              activeOpacity={0.7}
            >
              <Zap size={14} color={colors.textSecondary} />
              <Text style={[styles.toolText, { color: colors.textSecondary }]}>
                {selectedModel?.label ?? 'No model'}
              </Text>
              <ChevronDown
                size={14}
                color={colors.textSecondary}
                style={{
                  transform: [{ rotate: modelDropdownOpen ? '180deg' : '0deg' }],
                }}
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  brandText: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Empty state
  emptyContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  orynLogo: {
    width: 60,
    height: 60,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  subGreeting: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },

  // Suggestions
  suggestionsSection: {
    width: '100%',
    gap: 8,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  suggestionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  setupCard: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
    gap: 10,
  },
  setupTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  setupDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  setupBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 4,
  },
  setupBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Messages
  messageRow: {
    marginBottom: 12,
  },
  userRow: {
    alignSelf: 'flex-end',
  },
  assistantRow: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    maxWidth: '82%',
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },

  // Bottom
  bottomArea: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 120,
    paddingTop: 8,
    paddingBottom: 8,
    paddingRight: 8,
  },
  inputActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inputBtn: {
    padding: 4,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Toolbar
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    paddingBottom: 4,
  },
  toolPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  toolText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Dropdown
  dropdown: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
    minWidth: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: '500',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
