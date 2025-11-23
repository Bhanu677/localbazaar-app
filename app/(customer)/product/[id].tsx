import { useState, useRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, StyleSheet, ScrollView, Image, ActivityIndicator, Animated, Pressable } from 'react-native';
import { Text, Button, Snackbar, Chip } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appTheme } from '../../../theme';
import { addToCartApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

const { colors, spacing, radius } = appTheme;

export default function ProductDetailScreen() {
  const { id, name, description, price, inStock, imageUrl, shopId } = useLocalSearchParams<{
    id: string;
    name: string;
    description: string;
    price: string;
    inStock: string;
    imageUrl: string;
    shopId: string;
  }>();

  const insets = useSafeAreaInsets();
  const { phone } = useAuth();
  const [adding, setAdding] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  const productId = id ? parseInt(id, 10) : null;
  const productPrice = price ? parseFloat(price) : 0;
  const stockCount = inStock ? parseInt(inStock, 10) : 0;
  const isInStock = stockCount > 0;

  const handleAddToCart = async () => {
    if (!phone) {
      setSnackbarText('Please login again.');
      setSnackbarVisible(true);
      return;
    }

    if (!productId) {
      setSnackbarText('Invalid product ID');
      setSnackbarVisible(true);
      return;
    }

    if (!isInStock) {
      setSnackbarText('Product is out of stock');
      setSnackbarVisible(true);
      return;
    }

    try {
      setAdding(true);
      await addToCartApi(phone, productId, 1);
      setSnackbarText('Added to cart');
      setSnackbarVisible(true);
    } catch (e: any) {
      console.error('addToCart error', e);
      const errorMessage = e?.message || 'Failed to add to cart';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setAdding(false);
    }
  };

  if (!id || !name) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.errorText}>Product not found</Text>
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
      >
        {/* Product Image */}
        <View style={styles.imageContainer}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.productImage, styles.placeholderImage]}>
              <Text style={styles.placeholderText}>📦</Text>
              <Text style={styles.placeholderLabel}>No Image</Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.infoSection}>
          <View style={styles.headerRow}>
            <Text variant="headlineMedium" style={styles.productName}>
              {name}
            </Text>
            {!isInStock && (
              <Chip style={styles.outOfStockChip} textStyle={styles.outOfStockChipText}>
                Out of Stock
              </Chip>
            )}
          </View>

          {/* Price */}
          <Text variant="headlineLarge" style={styles.productPrice}>
            ₹{productPrice.toFixed(2)}
          </Text>

          {/* Stock Info */}
          <View style={styles.stockRow}>
            <Text variant="bodyMedium" style={[styles.stockText, isInStock ? styles.inStockText : styles.outOfStockText]}>
              {isInStock ? `In stock: ${stockCount} available` : 'Currently unavailable'}
            </Text>
          </View>

          {/* Description */}
          {description && (
            <View style={styles.descriptionSection}>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Description
              </Text>
              <Text variant="bodyMedium" style={styles.descriptionText}>
                {description}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add to Cart Button with press feedback */}
      <View
        style={[
          styles.buttonContainer,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <Pressable
          onPress={handleAddToCart}
          disabled={adding || !isInStock}
          style={({ pressed }) => [
            styles.addToCartButtonWrapper,
            (adding || !isInStock) && styles.addToCartButtonDisabled,
            pressed && !adding && isInStock && styles.addToCartButtonPressed,
          ]}
        >
          <Button
            mode="contained"
            onPress={handleAddToCart}
            disabled={adding || !isInStock}
            loading={adding}
            style={styles.addToCartButton}
            contentStyle={styles.addToCartButtonContent}
            labelStyle={styles.addToCartButtonLabel}
            icon={adding ? undefined : 'cart'}
          >
            {adding ? 'Adding...' : isInStock ? 'Add to Cart' : 'Out of Stock'}
          </Button>
        </Pressable>
      </View>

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
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: colors.error,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    backgroundColor: colors.card,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    backgroundColor: colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  placeholderLabel: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  productName: {
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  outOfStockChip: {
    backgroundColor: colors.error,
    height: 28,
  },
  outOfStockChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  productPrice: {
    fontWeight: '800',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  stockRow: {
    marginBottom: spacing.xl,
  },
  stockText: {
    fontSize: 15,
    fontWeight: '500',
  },
  inStockText: {
    color: colors.success,
  },
  outOfStockText: {
    color: colors.error,
  },
  descriptionSection: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  buttonContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  addToCartButtonWrapper: {
    width: '100%',
  },
  addToCartButtonPressed: {
    opacity: 0.8,
  },
  addToCartButtonDisabled: {
    opacity: 0.5,
  },
  addToCartButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    elevation: 0,
  },
  addToCartButtonContent: {
    paddingVertical: spacing.md,
  },
  addToCartButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

