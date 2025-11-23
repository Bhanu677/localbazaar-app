import { useState, useEffect } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Text, TextInput, Button, Snackbar } from 'react-native-paper';
import { useAuth } from '../../../context/AuthContext';
import { appTheme } from '../../../theme';
import { getProductsByShopId, updateProduct, getShopkeeperShop, Product, Shop } from '../../../lib/api';

const { colors, spacing, radius } = appTheme;

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { phone } = useAuth();
  const productId = id ? parseInt(id, 10) : null;

  const [shop, setShop] = useState<Shop | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!phone || !productId) {
        setLoading(false);
        return;
      }

      try {
        // Load shop
        const shopkeeperShop = await getShopkeeperShop(phone);
        if (!shopkeeperShop || !shopkeeperShop.id) {
          setSnackbarText('No shop found');
          setSnackbarVisible(true);
          setLoading(false);
          return;
        }
        setShop(shopkeeperShop);

        // Load products to find the one we're editing
        const products = await getProductsByShopId(shopkeeperShop.id);
        const foundProduct = products.find((p) => p.id === productId);

        if (!foundProduct) {
          setSnackbarText('Product not found');
          setSnackbarVisible(true);
          setLoading(false);
          return;
        }

        setProduct(foundProduct);
        setName(foundProduct.name);
        setDescription(foundProduct.description || '');
        setPrice(foundProduct.price.toString());
        setImageUrl(foundProduct.imageUrl || '');
      } catch (e: any) {
        console.error('loadData error', e);
        setSnackbarText('Failed to load product');
        setSnackbarVisible(true);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [phone, productId]);

  const handleSave = async () => {
    if (!productId) {
      setSnackbarText('Invalid product ID');
      setSnackbarVisible(true);
      return;
    }

    // Validation
    if (!name.trim()) {
      setSnackbarText('Product name is required');
      setSnackbarVisible(true);
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setSnackbarText('Please enter a valid price (greater than 0)');
      setSnackbarVisible(true);
      return;
    }

    try {
      setSaving(true);
      await updateProduct(productId, {
        name: name.trim(),
        description: description.trim() || undefined,
        price: priceNum,
        imageUrl: imageUrl.trim() || undefined,
      });

      setSnackbarText('Product updated successfully');
      setSnackbarVisible(true);

      // Navigate back after a short delay
      setTimeout(() => {
        router.back();
      }, 1000);
    } catch (e: any) {
      console.error('updateProduct error', e);
      const errorMessage = e?.message || 'Failed to update product';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading product...</Text>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.errorText}>Product not found</Text>
        <Button mode="contained" onPress={() => router.back()} style={styles.button}>
          Go Back
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text variant="headlineSmall" style={styles.title}>
          Edit Product
        </Text>

        <TextInput
          label="Product Name *"
          value={name}
          onChangeText={setName}
          mode="outlined"
          style={styles.input}
          autoCapitalize="words"
        />

        <TextInput
          label="Description"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={styles.input}
        />

        <TextInput
          label="Price (₹) *"
          value={price}
          onChangeText={setPrice}
          mode="outlined"
          keyboardType="decimal-pad"
          style={styles.input}
        />

        <TextInput
          label="Image URL (Optional)"
          value={imageUrl}
          onChangeText={setImageUrl}
          mode="outlined"
          keyboardType="url"
          style={styles.input}
        />

        <View style={styles.stockInfo}>
          <Text variant="bodyMedium" style={styles.stockLabel}>
            Current Stock: {product.inStock}
          </Text>
          <Text variant="bodySmall" style={styles.stockHint}>
            Use the Stock button on the products list to update stock
          </Text>
        </View>

        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          Save Changes
        </Button>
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
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
  },
  errorText: {
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.lg,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  title: {
    marginBottom: spacing.xl,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  input: {
    marginBottom: spacing.md,
  },
  stockInfo: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
  },
  stockLabel: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  stockHint: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  saveButton: {
    marginTop: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  saveButtonContent: {
    paddingVertical: spacing.sm,
  },
  button: {
    marginTop: spacing.md,
    borderRadius: radius.pill,
  },
});

