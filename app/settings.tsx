import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  Moon,
  Info,
  Shield,
  FileText,
  ExternalLink,
} from 'lucide-react-native';
import { useTheme } from '@/src/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, isDark, toggleDark } = useTheme();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <ChevronLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Settings
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Preferences ── */}
        <Text style={[styles.groupTitle, { color: colors.textMuted }]}>
          Preferences
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          {/* Dark Mode */}
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Moon size={18} color={colors.textSecondary} />
              <Text style={[styles.rowText, { color: colors.text }]}>
                Dark Mode
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDark}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={isDark ? colors.primaryForeground : colors.surface}
              ios_backgroundColor={colors.border}
            />
          </View>

        </View>

        {/* ── Legal ── */}
        <Text style={[styles.groupTitle, { color: colors.textMuted }]}>
          Legal
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => Linking.openURL('https://axoscribe.app/privacy')}
          >
            <View style={styles.rowLeft}>
              <Shield size={18} color={colors.textSecondary} />
              <Text style={[styles.rowText, { color: colors.text }]}>
                Privacy Policy
              </Text>
            </View>
            <ExternalLink size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => Linking.openURL('https://axoscribe.app/terms')}
          >
            <View style={styles.rowLeft}>
              <FileText size={18} color={colors.textSecondary} />
              <Text style={[styles.rowText, { color: colors.text }]}>
                Terms of Service
              </Text>
            </View>
            <ExternalLink size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* ── About ── */}
        <Text style={[styles.groupTitle, { color: colors.textMuted }]}>
          About
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => router.push('/about')}
          >
            <View style={styles.rowLeft}>
              <Info size={18} color={colors.textSecondary} />
              <Text style={[styles.rowText, { color: colors.text }]}>
                Oryn
              </Text>
            </View>
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>
              1.0.2
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.footerNote, { color: colors.textMuted }]}>
          All AI processing runs 100% on-device.{'\n'}
          No data ever leaves your phone.
        </Text>
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 60 },

  groupTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  group: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 28,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowText: { fontSize: 15, fontWeight: '500' },
  rowValue: { fontSize: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 50 },

  footerNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 20,
  },

});

