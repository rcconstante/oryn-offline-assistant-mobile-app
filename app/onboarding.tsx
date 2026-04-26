import { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  type ViewToken,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PAGES = [
  {
    id: '1',
    title: 'Meet Oryn',
    description: 'Your private AI assistant',
    image: require('@/assets/images/onboarding1.png'),
  },
  {
    id: '2',
    title: 'Works Offline',
    description:
      'No internet needed. Your AI runs locally, fast and always available.',
    image: require('@/assets/images/onboarding2.png'),
  },
  {
    id: '3',
    title: 'Private by Design',
    description: 'Your data stays on your device. No tracking. No cloud.',
    image: require('@/assets/images/onboarding3.png'),
  },
  {
    id: '4',
    title: 'Download\nMultiple Models',
    description:
      'Choose and download the best models for your needs. All offline.',
    image: require('@/assets/images/onboarding4.png'),
  },
  {
    id: '5',
    title: 'Ask Anything',
    description: 'Chat, get help, think, and create—anytime.',
    image: require('@/assets/images/onboarding5.png'),
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const isLastPage = currentIndex === PAGES.length - 1;

  const renderPage = ({ item }: { item: (typeof PAGES)[number] }) => {
    return (
      <View style={[styles.page, { width: SCREEN_WIDTH }]}>
        <View style={styles.imageWrapper}>
          <Image
            source={item.image}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        <View style={styles.textSection}>
          <Text style={[styles.pageTitle, { color: '#0A0A0A' }]}>
            {item.title}
          </Text>
          <Text style={[styles.pageDesc, { color: '#555555' }]}>
            {item.description}
          </Text>
        </View>

        {/* Dots below text on every page */}
        <View style={styles.dots}>
          {PAGES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    i === currentIndex ? '#0A0A0A' : '#E8EAED',
                },
              ]}
            />
          ))}
        </View>

        {/* Get Started only on last page */}
        {item.id === '5' && (
          <TouchableOpacity
            style={[styles.ctaButton, { backgroundColor: '#0A0A0A' }]}
            onPress={onComplete}
            activeOpacity={0.85}
          >
            <Text
              style={[styles.ctaText, { color: '#FFFFFF' }]}
            >
              Get Started
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: '#FFFFFF' }]}
      edges={['top', 'bottom']}
    >
      {/* Skip */}
      <View style={styles.topBar}>
        {!isLastPage ? (
          <TouchableOpacity onPress={onComplete} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: '#8E8E93' }]}>
              Skip
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
      </View>

      {/* Pages */}
      <FlatList
        data={PAGES}
        renderItem={renderPage}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 4,
  },
  skipText: { fontSize: 15, fontWeight: '500' },

  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 20,
    paddingBottom: 24,
  },
  imageWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  image: {
    width: SCREEN_WIDTH * 0.75,
    height: SCREEN_WIDTH * 0.75,
    maxHeight: 320,
  },
  textSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 12,
  },
  pageDesc: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },

  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ctaButton: {
    height: 52,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    minWidth: 180,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
