import { useState, useEffect, useRef } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { View, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator, Animated } from 'react-native';
import { Card, Text, Chip, Snackbar, Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appTheme } from '../../../theme';
import { addToCartApi, getShopById, getProductsByShopId, Shop, Product } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { SkeletonCard } from '../../../components/SkeletonCard';

const { colors, spacing, radius } = appTheme;

// Product Card Component with pop animation
function ProductCard({
  product,
  onAddToCart,
  onProductPress,
  isLoading,
}: {
  product: Product;
  onAddToCart: (productId: number) => void;
  onProductPress: () => void;
  isLoading: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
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
  
  return (
    <Pressable 
      onPress={onProductPress} 
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.productCardWrapper}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Card style={styles.productCard} mode="elevated" elevation={2}>
          <Card.Content style={styles.productCardContent}>
            <Pressable onPress={onProductPress} style={styles.productInfo}>
              <Text variant="titleMedium" style={styles.productName}>
                {product.name}
              </Text>
              {product.description && (
                <Text variant="bodySmall" style={styles.productDescription}>
                  {product.description}
                </Text>
              )}
              <View style={styles.productFooter}>
                <Text variant="headlineSmall" style={styles.productPrice}>
                  ₹{product.price}
                </Text>
                <Text variant="bodySmall" style={styles.productStock}>
                  {product.inStock > 0 ? `In stock (${product.inStock})` : 'Out of stock'}
                </Text>
              </View>
            </Pressable>
            <View style={styles.cartButtonContainer}>
              <Button
                mode="contained"
                onPress={(e) => {
                  e.stopPropagation();
                  onAddToCart(product.id);
                }}
                disabled={isLoading || product.inStock === 0}
                loading={isLoading}
                style={styles.addToCartButton}
                contentStyle={styles.addToCartButtonContent}
                labelStyle={styles.addToCartButtonLabel}
                icon={isLoading ? undefined : "cart"}
              >
                {isLoading ? 'Adding...' : 'Add to Cart'}
              </Button>
            </View>
          </Card.Content>
        </Card>
      </Animated.View>
    </Pressable>
  );
}

export default function ShopDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { phone } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');
  const [addingId, setAddingId] = useState<number | null>(null);

  const loadShop = async () => {
    if (!id) {
      setError('Shop ID not found');
      setLoading(false);
      return;
    }

    const shopId = Number(id);
    if (isNaN(shopId)) {
      setError('Invalid shop ID');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const [shopData, productsData] = await Promise.all([
        getShopById(shopId),
        getProductsByShopId(shopId),
      ]);

      if (!shopData) {
        setError('Shop not found');
        setSnackbarText('Shop not found');
        setSnackbarVisible(true);
      } else {
        setShop(shopData);
      }

      setProducts(productsData);
    } catch (e: any) {
      console.error('loadShop error', e);
      const errorMessage = e?.message || 'Failed to load shop details';
      setError(errorMessage);
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadShop();
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    loadShop();
  };

  const handleProductPress = (product: Product) => {
    // Navigate to product detail screen with product data
    router.push({
      pathname: '/(customer)/product/[id]',
      params: {
        id: product.id.toString(),
        name: product.name,
        description: product.description || '',
        price: product.price.toString(),
        inStock: product.inStock.toString(),
        imageUrl: product.imageUrl || '',
        shopId: product.shopId.toString(),
      },
    });
  };

  const handleAddToCart = async (productId: number) => {
    if (!phone) {
      setSnackbarText('Please login again – phone missing');
      setSnackbarVisible(true);
      return;
    }
    try {
      setAddingId(productId);
      await addToCartApi(phone, productId, 1);
      setSnackbarText('Added to cart');
      setSnackbarVisible(true);
    } catch (e: any) {
      console.error('addToCart error', e);
      const errorMessage = e?.message || 'Failed to add to cart';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setAddingId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Shop Header Skeleton */}
          <View style={styles.shopHeader}>
            <View style={[styles.skeletonLine, { width: '60%', height: 28, marginBottom: spacing.md }]} />
            <View style={[styles.skeletonLine, { width: '40%', height: 16 }]} />
          </View>

          {/* Banner Skeleton */}
          <View style={[styles.banner, { minHeight: 100, justifyContent: 'center', alignItems: 'center' }]}>
            <View style={[styles.skeletonLine, { width: '50%', height: 20 }]} />
          </View>

          {/* Products Section Skeleton */}
          <View style={styles.productsSection}>
            <View style={[styles.skeletonLine, { width: '40%', height: 20, marginBottom: spacing.md }]} />
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} variant="product" />
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  if (error && !shop) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Shop Header */}
        {shop && (
          <>
            <View style={styles.shopHeader}>
              <Text variant="headlineMedium" style={styles.shopName}>
                {shop.name}
              </Text>
              <View style={styles.shopMeta}>
                <Chip style={styles.categoryChip} textStyle={styles.categoryChipText}>
                  {shop.category}
                </Chip>
                {shop.distanceKm && (
                  <Text variant="bodyMedium" style={styles.distance}>
                    {shop.distanceKm} km away
                  </Text>
                )}
              </View>
            </View>

            {/* Info Banner */}
            <View style={styles.banner}>
              <View style={styles.bannerContent}>
                <Text style={styles.bannerIcon}>🏪</Text>
                <Text variant="titleMedium" style={styles.bannerText}>
                  Local Store
                </Text>
                <Text variant="bodySmall" style={styles.bannerSubtext}>
                  Supporting your neighborhood
                </Text>
              </View>
            </View>
          </>
        )}

        {/* Popular Items Section */}
        <View style={styles.productsSection}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Popular Items
          </Text>
          {products.length === 0 ? (
            <Text style={styles.emptyText}>No products available</Text>
          ) : (
            products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                onProductPress={() => handleProductPress(product)}
                isLoading={addingId === product.id}
              />
            ))
          )}
        </View>
      </ScrollView>
      
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
      >
        {snackbarText}
      </Snackbar>
    </View>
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
  shopHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  shopName: {
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  shopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  categoryChip: {
    backgroundColor: colors.secondary,
    height: 32,
    borderRadius: radius.pill,
  },
  categoryChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  distance: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  banner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.secondary,
    padding: spacing.lg,
    minHeight: 100,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  bannerContent: {
    alignItems: 'center',
  },
  bannerIcon: {
    fontSize: 32,
    marginBottom: spacing.xs,
  },
  bannerText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  bannerSubtext: {
    color: '#FFFFFF',
    opacity: 0.9,
  },
  productsSection: {
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  productCard: {
    marginBottom: spacing.sm,
    marginHorizontal: 0,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  productCardContent: {
    padding: spacing.lg,
    flexDirection: 'column',
    gap: spacing.md,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  productDescription: {
    color: colors.textSecondary,
    marginBottom: spacing.md,
    fontSize: 13,
  },
  productFooter: {
    marginTop: spacing.xs,
  },
  productPrice: {
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  productStock: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  productCardWrapper: {
    marginBottom: spacing.sm,
  },
  cartButtonContainer: {
    alignSelf: 'flex-start',
    width: '100%',
  },
  addToCartButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    elevation: 0,
  },
  addToCartButtonContent: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addToCartButtonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `rgba(255, 107, 44, 0.1)`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonIcon: {
    fontSize: 20,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: 14,
  },
  errorText: {
    color: colors.error,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  skeletonLine: {
    backgroundColor: colors.borderSubtle,
    borderRadius: radius.sm,
    height: 16,
  },
});
