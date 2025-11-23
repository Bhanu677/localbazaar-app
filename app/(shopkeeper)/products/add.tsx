import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, Snackbar, ActivityIndicator } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { appTheme } from '../../../theme';
import { createProduct, getShopkeeperShop, Shop } from '../../../lib/api';

const { colors, spacing, radius } = appTheme;

export default function AddProductScreen() {
  const { phone } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [inStock, setInStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const loadShop = async () => {
      if (!phone) {
        setLoading(false);
        return;
      }

      try {
        const shopkeeperShop = await getShopkeeperShop(phone);
        if (!shopkeeperShop || !shopkeeperShop.id) {
          setSnackbarText('No shop found. Please create a shop first.');
          setSnackbarVisible(true);
        } else {
          setShop(shopkeeperShop);
        }
      } catch (e: any) {
        console.error('loadShop error', e);
        setSnackbarText('Failed to load shop information');
        setSnackbarVisible(true);
      } finally {
        setLoading(false);
      }
    };

    loadShop();
  }, [phone]);

  const handleSave = async () => {
    if (!shop || !shop.id) {
      setSnackbarText('Shop not found');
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

    const stockNum = parseInt(inStock, 10);
    if (isNaN(stockNum) || stockNum < 0) {
      setSnackbarText('Please enter a valid stock quantity (>= 0)');
      setSnackbarVisible(true);
      return;
    }

    try {
      setSaving(true);
      await createProduct({
        shopId: shop.id,
        name: name.trim(),
        description: description.trim() || undefined,
        price: priceNum,
        inStock: stockNum,
        imageUrl: imageUrl.trim() || undefined,
      });

      setSnackbarText('Product created successfully');
      setSnackbarVisible(true);

      // Navigate back after a short delay
      setTimeout(() => {
        router.back();
      }, 1000);
    } catch (e: any) {
      console.error('createProduct error', e);
      const errorMessage = e?.message || 'Failed to create product';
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
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!shop) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.errorText}>No shop found. Please create a shop first.</Text>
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
          Add New Product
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
          label="Stock Quantity *"
          value={inStock}
          onChangeText={setInStock}
          mode="outlined"
          keyboardType="numeric"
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

        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          Save Product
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

