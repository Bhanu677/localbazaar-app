import { useState, useEffect, useMemo, useRef } from 'react';
import { View, FlatList, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Animated, Pressable } from 'react-native';
import { Card, Chip, Text, Button, IconButton, Searchbar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { appTheme } from '../../theme';
import { getShops, type Shop } from '../../lib/api';
import { SkeletonCard } from '../../components/SkeletonCard';

const { colors, spacing, radius } = appTheme;

// Category Chip Component
function CategoryChip({ 
  categoryName, 
  isSelected, 
  onPress 
}: { 
  categoryName: string; 
  isSelected: boolean; 
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress}>
      <View
        style={[
          styles.categoryChip,
          {
            backgroundColor: isSelected
              ? colors.secondary
              : `rgba(163, 108, 255, 0.12)`,
          },
        ]}
      >
        <Text
          style={[
            styles.categoryChipText,
            { color: isSelected ? '#FFFFFF' : colors.textPrimary },
          ]}
        >
          {categoryName}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// Shop Card Component with pop animation
function ShopCard({ shop }: { shop: Shop }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const distanceText = shop.distanceKm 
    ? `${shop.distanceKm.toFixed(1)} km` 
    : 'Nearby';
  
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  };

  const handlePress = () => {
    router.push(`/(customer)/shop/${shop.id}`);
  };
  
  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Card style={styles.shopCard} mode="elevated" elevation={2}>
          <Card.Content style={styles.shopCardContent}>
            <View style={styles.shopCardHeader}>
              <View style={styles.shopCardInfo}>
                <Text variant="titleLarge" style={styles.shopName}>
                  {shop.name}
                </Text>
                <Text variant="bodyMedium" style={styles.shopCategory}>
                  {shop.category} • {distanceText}
                </Text>
              </View>
            </View>
            <View style={styles.shopTags}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>Open</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>Fast delivery</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>4.5★</Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      </Animated.View>
    </Pressable>
  );
}

export default function CustomerHome() {
  const { phone } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchShops = async () => {
      try {
        setLoading(true);
        setError(null);
        const fetchedShops = await getShops();
        setShops(fetchedShops);
      } catch (err: any) {
        console.error('Error fetching shops:', err);
        setError(err?.message || 'Failed to load shops. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchShops();
  }, []);

  // Derive categories from shops list
  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(shops.map((shop) => shop.category).filter(Boolean))
    ).sort();
    return ['ALL', ...uniqueCategories];
  }, [shops]);

  const handleCategoryPress = (categoryName: string) => {
    if (selectedCategory === categoryName) {
      setSelectedCategory('ALL');
    } else {
      setSelectedCategory(categoryName);
    }
  };

  // Filter shops by category and search query
  const displayedShops = useMemo(() => {
    let filtered = shops;

    // Filter by category
    if (selectedCategory !== 'ALL') {
      filtered = filtered.filter(
        (shop) => shop.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Filter by search query
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter((shop) => {
        const nameMatch = shop.name.toLowerCase().includes(query);
        const categoryMatch = shop.category.toLowerCase().includes(query);
        const cityMatch = shop.city?.toLowerCase().includes(query) || false;
        const pincodeMatch = shop.pincode?.toLowerCase().includes(query) || false;
        return nameMatch || categoryMatch || cityMatch || pincodeMatch;
      });
    }

    return filtered;
  }, [shops, selectedCategory, searchQuery]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text variant="bodyMedium" style={styles.headerTitle}>
            Home
          </Text>
          <IconButton
            icon="account"
            size={24}
            iconColor={colors.textPrimary}
            onPress={() => router.push('/(customer)/profile')}
            style={styles.profileIcon}
          />
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Search shops, categories, locations..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor={colors.textSecondary}
            elevation={0}
          />
        </View>

        {/* Greeting Card with Gradient */}
        <View style={styles.greetingCardContainer}>
          <LinearGradient
            colors={[colors.secondary, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.greetingCard}
          >
            <Text variant="headlineLarge" style={styles.greetingText}>
              Namaste 👋
            </Text>
            <Text variant="bodyLarge" style={styles.greetingSubtext}>
              Discover stores around you
            </Text>
            <View style={styles.localChip}>
              <Text style={styles.localChipText}>Local deliveries only</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Categories
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {categories.map((categoryName) => (
              <CategoryChip
                key={categoryName}
                categoryName={categoryName}
                isSelected={selectedCategory === categoryName}
                onPress={() => handleCategoryPress(categoryName)}
              />
            ))}
          </ScrollView>
        </View>

            {/* Shops near you */}
            <View style={styles.section}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Shops near you
              </Text>
              {loading ? (
                <View style={styles.skeletonContainer}>
                  {[1, 2, 3, 4].map((i) => (
                    <SkeletonCard key={i} variant="shop" />
                  ))}
                </View>
              ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Button
                mode="outlined"
                onPress={() => {
                  setError(null);
                  setLoading(true);
                  getShops()
                    .then(setShops)
                    .catch((err: any) => {
                      setError(err?.message || 'Failed to load shops.');
                    })
                    .finally(() => setLoading(false));
                }}
                style={styles.retryButton}
              >
                Retry
              </Button>
            </View>
          ) : displayedShops.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {searchQuery
                  ? `No shops found matching "${searchQuery}"${selectedCategory !== 'ALL' ? ` in ${selectedCategory}` : ''}.`
                  : selectedCategory !== 'ALL'
                  ? `No shops found in ${selectedCategory}.`
                  : 'No shops available.'}
              </Text>
            </View>
          ) : (
            displayedShops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))
          )}
        </View>

        {/* Bottom padding for sticky button */}
        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View style={styles.stickyButtonContainer}>
        <Button
          mode="contained"
          onPress={() => router.push('/(customer)/cart')}
          style={styles.cartButton}
          contentStyle={styles.cartButtonContent}
          labelStyle={styles.cartButtonLabel}
        >
          View Cart
        </Button>
      </View>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.bottomBarItem} onPress={() => {}}>
          <IconButton icon="menu" size={24} iconColor={colors.textSecondary} />
          <Text variant="labelSmall" style={styles.bottomBarLabel}>Menu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomBarItem}
          onPress={() => router.push('/(customer)/orders')}
        >
          <IconButton icon="clipboard-list" size={24} iconColor={colors.primary} />
          <Text variant="labelSmall" style={[styles.bottomBarLabel, styles.bottomBarLabelActive]}>
            My Orders
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomBarItem}
          onPress={() => router.push('/(customer)/profile')}
        >
          <IconButton icon="account" size={24} iconColor={colors.textSecondary} />
          <Text variant="labelSmall" style={styles.bottomBarLabel}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
  profileIcon: {
    margin: 0,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchBar: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    elevation: 0,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  searchInput: {
    fontSize: 15,
  },
  greetingCardContainer: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  greetingCard: {
    borderRadius: radius.lg,
    padding: spacing.xl,
    minHeight: 140,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  greetingText: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  greetingSubtext: {
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: spacing.md,
  },
  localChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  localChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  section: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  categoryList: {
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    marginRight: spacing.sm,
    minHeight: 40,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  shopCard: {
    marginBottom: spacing.sm,
    marginHorizontal: 0,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  shopCardContent: {
    padding: spacing.lg,
  },
  shopCardHeader: {
    marginBottom: spacing.md,
  },
  shopCardInfo: {
    flex: 1,
  },
  shopName: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  shopCategory: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  shopTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tag: {
    backgroundColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  tagText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  stickyButtonContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  cartButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    elevation: 0,
  },
  cartButtonContent: {
    paddingVertical: spacing.sm,
  },
  cartButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingVertical: spacing.sm,
    paddingBottom: spacing.lg,
  },
  bottomBarItem: {
    alignItems: 'center',
    flex: 1,
  },
  bottomBarLabel: {
    color: colors.textSecondary,
    marginTop: -spacing.sm,
    fontSize: 11,
  },
  bottomBarLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: 14,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  retryButton: {
    marginTop: spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  skeletonContainer: {
    gap: spacing.sm,
  },
});
