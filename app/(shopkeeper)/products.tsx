import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert, Image } from 'react-native';
import { Card, Text, Button, FAB, ActivityIndicator, Snackbar, Dialog, TextInput, Portal } from 'react-native-paper';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { appTheme } from '../../theme';
import {
  getProductsByShopId,
  deleteProduct,
  updateProductStock,
  getShopkeeperShop,
  Product,
  Shop,
} from '../../lib/api';

const { colors, spacing, radius } = appTheme;

export default function ProductsScreen() {
  const { phone } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  // Update stock dialog state
  const [stockDialogVisible, setStockDialogVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockInput, setStockInput] = useState('');
  const [updatingStock, setUpdatingStock] = useState(false);

  const loadShop = async () => {
    if (!phone) return null;
    try {
      const shopkeeperShop = await getShopkeeperShop(phone);
      return shopkeeperShop;
    } catch (e: any) {
      console.error('loadShop error', e);
      return null;
    }
  };

  const loadProducts = async () => {
    if (!phone) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      // First, get shopkeeper's shop
      let shopkeeperShop = shop;
      if (!shopkeeperShop) {
        shopkeeperShop = await loadShop();
        if (shopkeeperShop) {
          setShop(shopkeeperShop);
        }
      }

      if (!shopkeeperShop || !shopkeeperShop.id) {
        setSnackbarText('No shop found. Please create a shop first.');
        setSnackbarVisible(true);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const fetchedProducts = await getProductsByShopId(shopkeeperShop.id);
      setProducts(fetchedProducts);
    } catch (e: any) {
      console.error('loadProducts error', e);
      const errorMessage = e?.message || 'Failed to load products';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [phone]);

  useFocusEffect(
    useCallback(() => {
      if (phone) {
        loadProducts();
      }
    }, [phone])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProducts();
  };

  const handleDelete = async (product: Product) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteProduct(product.id);
              setSnackbarText('Product deleted successfully');
              setSnackbarVisible(true);
              await loadProducts();
            } catch (e: any) {
              console.error('deleteProduct error', e);
              const errorMessage = e?.message || 'Failed to delete product';
              setSnackbarText(errorMessage);
              setSnackbarVisible(true);
            }
          },
        },
      ]
    );
  };

  const handleUpdateStock = (product: Product) => {
    setSelectedProduct(product);
    setStockInput(product.inStock.toString());
    setStockDialogVisible(true);
  };

  const handleSaveStock = async () => {
    if (!selectedProduct) return;

    const newStock = parseInt(stockInput, 10);
    if (isNaN(newStock) || newStock < 0) {
      setSnackbarText('Please enter a valid stock number (>= 0)');
      setSnackbarVisible(true);
      return;
    }

    try {
      setUpdatingStock(true);
      await updateProductStock(selectedProduct.id, newStock);
      setSnackbarText('Stock updated successfully');
      setSnackbarVisible(true);
      setStockDialogVisible(false);
      setSelectedProduct(null);
      setStockInput('');
      await loadProducts();
    } catch (e: any) {
      console.error('updateStock error', e);
      const errorMessage = e?.message || 'Failed to update stock';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setUpdatingStock(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.title}>
        My Products
      </Text>

      {products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No products yet.</Text>
          <Text style={styles.emptySubtext}>Tap the + button to add your first product.</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {products.map((product) => (
            <Card key={product.id} style={styles.productCard} mode="elevated" elevation={2}>
              <Card.Content>
                <View style={styles.productHeader}>
                  {product.imageUrl ? (
                    <Image source={{ uri: product.imageUrl }} style={styles.productImage} />
                  ) : (
                    <View style={[styles.productImage, styles.placeholderImage]}>
                      <Text style={styles.placeholderText}>📦</Text>
                    </View>
                  )}
                  <View style={styles.productInfo}>
                    <Text variant="titleMedium" style={styles.productName}>
                      {product.name}
                    </Text>
                    <Text variant="headlineSmall" style={styles.productPrice}>
                      ₹{product.price}
                    </Text>
                    <Text variant="bodySmall" style={styles.productStock}>
                      Stock: {product.inStock}
                    </Text>
                    {product.description && (
                      <Text variant="bodySmall" style={styles.productDescription} numberOfLines={2}>
                        {product.description}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.productActions}>
                  <Button
                    mode="outlined"
                    onPress={() => router.push(`/(shopkeeper)/products/${product.id}`)}
                    style={styles.actionButton}
                    icon="pencil"
                  >
                    Edit
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => handleUpdateStock(product)}
                    style={styles.actionButton}
                    icon="package-variant"
                  >
                    Stock
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => handleDelete(product)}
                    style={[styles.actionButton, styles.deleteButton]}
                    textColor={colors.error}
                    icon="delete"
                  >
                    Delete
                  </Button>
                </View>
              </Card.Content>
            </Card>
          ))}
        </ScrollView>
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/(shopkeeper)/products/add')}
        label="Add Product"
      />

      {/* Update Stock Dialog */}
      <Portal>
        <Dialog
          visible={stockDialogVisible}
          onDismiss={() => {
            setStockDialogVisible(false);
            setSelectedProduct(null);
            setStockInput('');
          }}
        >
          <Dialog.Title>Update Stock</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium" style={styles.dialogLabel}>
              Product: {selectedProduct?.name}
            </Text>
            <TextInput
              label="Stock Quantity"
              value={stockInput}
              onChangeText={setStockInput}
              keyboardType="numeric"
              mode="outlined"
              style={styles.dialogInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => {
                setStockDialogVisible(false);
                setSelectedProduct(null);
                setStockInput('');
              }}
            >
              Cancel
            </Button>
            <Button
              onPress={handleSaveStock}
              loading={updatingStock}
              disabled={updatingStock}
              mode="contained"
            >
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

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
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
  },
  title: {
    marginBottom: spacing.lg,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  productCard: {
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  productHeader: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    marginRight: spacing.md,
  },
  placeholderImage: {
    backgroundColor: colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 32,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  productPrice: {
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  productStock: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  productDescription: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  productActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  deleteButton: {
    borderColor: colors.error,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.primary,
  },
  dialogLabel: {
    marginBottom: spacing.md,
    color: colors.textPrimary,
  },
  dialogInput: {
    marginBottom: spacing.sm,
  },
});
