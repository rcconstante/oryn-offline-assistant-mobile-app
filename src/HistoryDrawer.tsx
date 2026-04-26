import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Modal,
  Dimensions,
  Platform,
  FlatList,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Search, FileText, Clock, ChevronRight, HardDrive, Pencil, Trash2 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from './theme';
import {
  loadHistory,
  deleteEntry,
  updateEntryTitle,
  ChatEntry,
  formatEntryDate,
  formatEntryTime,
} from './historyStorage';
import { triggerLoadConversation } from './conversationEvents';

const DRAWER_WIDTH = Math.round(Dimensions.get('window').width * 0.82);

// ── Context ───────────────────────────────────────────────────────────────────
interface HistoryDrawerContextType {
  openHistory: () => void;
  closeHistory: () => void;
}

const HistoryDrawerContext = createContext<HistoryDrawerContextType>({
  openHistory: () => {},
  closeHistory: () => {},
});

export function useHistoryDrawer() {
  return useContext(HistoryDrawerContext);
}

// ── Provider + Drawer UI ──────────────────────────────────────────────────────
export function HistoryDrawerProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [visible, setVisible] = useState(false);
  const [items, setItems] = useState<ChatEntry[]>([]);
  const [query, setQuery] = useState('');
  const [actionModal, setActionModal] = useState<{ visible: boolean; item: ChatEntry | null }>({
    visible: false,
    item: null,
  });
  const [editTitle, setEditTitle] = useState('');
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  // Reload history whenever drawer opens
  useEffect(() => {
    if (visible) {
      loadHistory().then(setItems).catch(() => {});
    }
  }, [visible]);

  const openHistory = useCallback(() => {
    setQuery('');
    setVisible(true);
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
        speed: 18,
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, backdropAnim]);

  const closeHistory = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 210,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 210,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  }, [slideAnim, backdropAnim]);

  const handleItemPress = useCallback(
    (item: ChatEntry) => {
      closeHistory();
      triggerLoadConversation(item);
    },
    [closeHistory],
  );

  const handleLongPress = useCallback((item: ChatEntry) => {
    setEditTitle(item.title);
    setActionModal({ visible: true, item });
  }, []);

  const handleDeleteItem = useCallback(async () => {
    if (!actionModal.item) return;
    await deleteEntry(actionModal.item.id);
    setItems((prev) => prev.filter((i) => i.id !== actionModal.item!.id));
    setActionModal({ visible: false, item: null });
  }, [actionModal.item]);

  const handleSaveTitle = useCallback(async () => {
    if (!actionModal.item || !editTitle.trim()) return;
    await updateEntryTitle(actionModal.item.id, editTitle.trim());
    setItems((prev) =>
      prev.map((i) => (i.id === actionModal.item!.id ? { ...i, title: editTitle.trim() } : i))
    );
    setActionModal({ visible: false, item: null });
  }, [actionModal.item, editTitle]);

  const filtered =
    query.trim().length > 0
      ? items.filter(
          (i) =>
            i.title.toLowerCase().includes(query.toLowerCase()) ||
            i.text.toLowerCase().includes(query.toLowerCase()),
        )
      : items;

  const paddingTop = insets.top + (Platform.OS === 'android' ? 12 : 8);
  const paddingBottom = Math.max(insets.bottom, 16);

  return (
    <HistoryDrawerContext.Provider value={{ openHistory, closeHistory }}>
      {children}

      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeHistory}
      >
        {/* Backdrop — tap to close */}
        <TouchableWithoutFeedback onPress={closeHistory} accessibilityLabel="Close history">
          <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
        </TouchableWithoutFeedback>

        {/* Drawer panel */}
        <Animated.View
          style={[
            styles.drawer,
            {
              backgroundColor: colors.surface,
              paddingTop,
              paddingBottom,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {/* Header row */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>History</Text>
            <TouchableOpacity
              onPress={closeHistory}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceVariant }]}
              accessibilityLabel="Close history drawer"
              accessibilityRole="button"
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View style={[styles.searchBar, { backgroundColor: colors.surfaceVariant }]}>
            <Search size={15} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search history…"
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={13} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Model selector */}
          <TouchableOpacity
            style={[styles.modelRow, { backgroundColor: colors.surfaceVariant }]}
            onPress={() => {
              closeHistory();
              setTimeout(() => router.push('/models'), 220);
            }}
            activeOpacity={0.7}
          >
            <HardDrive size={15} color={colors.textMuted} />
            <Text style={[styles.modelText, { color: colors.textSecondary }]}>
              Models
            </Text>
            <ChevronRight size={14} color={colors.textMuted} />
          </TouchableOpacity>

          {/* List or empty state */}
          {filtered.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceVariant }]}>
                <FileText size={28} color={colors.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {query.length > 0 ? 'No results' : 'No chats yet'}
              </Text>
              <Text style={[styles.emptySubText, { color: colors.textMuted }]}>
                {query.length > 0
                  ? 'Try a different search term'
                  : 'Your conversations will appear here'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.item, { borderBottomColor: colors.border }]}
                  onPress={() => handleItemPress(item)}
                  onLongPress={() => handleLongPress(item)}
                  activeOpacity={0.6}
                >
                  <View style={styles.itemBody}>
                    <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={styles.itemMeta}>
                      <Clock size={11} color={colors.textMuted} />
                      <Text style={[styles.itemMetaText, { color: colors.textMuted }]}>
                        {formatEntryDate(item.date)} · {formatEntryTime(item.date)}
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            />
          )}
        </Animated.View>
      </Modal>

      {/* Action Modal — Edit / Delete */}
      <Modal
        visible={actionModal.visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setActionModal({ visible: false, item: null })}
      >
        <TouchableWithoutFeedback
          onPress={() => setActionModal({ visible: false, item: null })}
        >
          <View style={styles.actionBackdrop}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View
                style={[styles.actionSheet, { backgroundColor: colors.surface }]}
              >
                <Text style={[styles.actionTitle, { color: colors.text }]}>
                  {actionModal.item?.title}
                </Text>

                <TextInput
                  style={[
                    styles.actionInput,
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceVariant,
                      borderColor: colors.border,
                    },
                  ]}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="Edit title…"
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                  activeOpacity={0.8}
                  onPress={handleSaveTitle}
                >
                  <Pencil size={16} color={colors.primaryForeground} />
                  <Text
                    style={[
                      styles.actionBtnText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Save Title
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
                  activeOpacity={0.8}
                  onPress={handleDeleteItem}
                >
                  <Trash2 size={16} color="#EF4444" />
                  <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>
                    Delete Conversation
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
                  activeOpacity={0.8}
                  onPress={() => setActionModal({ visible: false, item: null })}
                >
                  <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </HistoryDrawerContext.Provider>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    shadowColor: '#000',
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: '700' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    gap: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  emptySubText: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  listContent: { paddingBottom: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  itemBody: { flex: 1, gap: 4 },
  itemTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  itemMetaText: { fontSize: 11, lineHeight: 14 },
  itemPreview: { fontSize: 13, lineHeight: 18 },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  modelText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  actionBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  actionSheet: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  actionInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
