import { View, Text, StyleSheet, TouchableOpacity, Linking, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ExternalLink, Github, Globe } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/src/theme';

export default function AboutScreen() {
  const router = useRouter();
  const { colors } = useTheme();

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>About</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Card */}
        <View style={[styles.brandCard, { backgroundColor: colors.surface }]}>
          <Image
            source={require('@/assets/images/oryn.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={[styles.appName, { color: colors.text }]}>Oryn</Text>
          <Text style={[styles.tagline, { color: colors.textMuted }]}>
            Offline AI, always yours.
          </Text>
          <Text style={[styles.version, { color: colors.textMuted }]}>Version 1.0.2</Text>
        </View>

        {/* Description */}
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Oryn is a privacy-first, offline AI assistant that runs entirely on your device.
          No cloud. No tracking. Just you and your model.
        </Text>

        {/* Developer */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Developer
          </Text>
          <Text style={[styles.devName, { color: colors.text }]}>
            Richmond Constante
          </Text>

          <TouchableOpacity
            style={styles.linkRow}
            activeOpacity={0.7}
            onPress={() => Linking.openURL('https://rcconstante.dev')}
          >
            <Globe size={18} color={colors.primary} />
            <Text style={[styles.linkText, { color: colors.text }]}>
              Portfolio
            </Text>
            <ExternalLink size={14} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.linkRow}
            activeOpacity={0.7}
            onPress={() => Linking.openURL('https://github.com/rcconstante')}
          >
            <Github size={18} color={colors.primary} />
            <Text style={[styles.linkText, { color: colors.text }]}>
              GitHub
            </Text>
            <ExternalLink size={14} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Tech Stack */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            Powered By
          </Text>
          <Text style={[styles.techText, { color: colors.textSecondary }]}>
            React Native · Expo{'\n'}
            llama.rn · whisper.rn{'\n'}
            On-device inference
          </Text>
        </View>

        <Text style={[styles.footer, { color: colors.textMuted }]}>
          Built with care in the Philippines.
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
  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },

  brandCard: {
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  logo: { width: 72, height: 72, marginBottom: 16 },
  appName: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  tagline: { fontSize: 14, marginBottom: 8 },
  version: { fontSize: 12, fontWeight: '500' },

  description: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 28,
    paddingHorizontal: 8,
  },

  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 14,
  },
  devName: { fontSize: 16, fontWeight: '600', marginBottom: 16 },

  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  linkText: { flex: 1, fontSize: 15, fontWeight: '500' },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 30 },

  techText: {
    fontSize: 14,
    lineHeight: 22,
  },

  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
