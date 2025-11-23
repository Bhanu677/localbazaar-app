import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button, ActivityIndicator, Snackbar, IconButton, Card, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { getCart, updateCartItemApi, createOrderApi, getAddresses, Address } from '../../lib/api';

type CartItemType = {
  id: number;
  quantity: number;
  product: {
    id: number;
    name: string;
    price: number;
    description?: string | null;
    shopId?: number; // Direct shopId if available
    shop?: {
      id: number;
      name?: string;
    }; // Nested shop object from backend
  } | null;
};

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { phone } = useAuth();
  const [items, setItems] = useState<CartItemType[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  // Address state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [addressLoading, setAddressLoading] = useState(true);

  const loadCart = async () => {
    if (!phone) return;
    try {
      const data = await getCart(phone);
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      console.error('loadCart error', e);
      setSnackbarText('Failed to load cart');
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadAddresses = async () => {
    if (!phone) {
      setAddressLoading(false);
      return;
    }

    try {
      const fetchedAddresses = await getAddresses(phone);
      setAddresses(fetchedAddresses);
      
      // Choose default address or first address
      const defaultAddr = fetchedAddresses.find(a => a.isDefault) ?? fetchedAddresses[0] ?? null;
      setSelectedAddress(defaultAddr);
    } catch (e: any) {
      console.error('loadAddresses error', e);
      const errorMessage = e?.message || 'Failed to load addresses';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
    loadAddresses();
  }, [phone]);

  // Reload addresses when screen comes into focus (e.g., after returning from Addresses screen)
  useFocusEffect(
    useCallback(() => {
      if (phone) {
        loadAddresses();
      }
    }, [phone])
  );

  const handleChangeQty = async (productId: number, newQty: number) => {
    if (!phone) return;
    try {
      // Allow setting quantity to 0 to remove item
      await updateCartItemApi(phone, productId, newQty);
      await loadCart();
    } catch (e) {
      console.error('updateCart error', e);
      setSnackbarText('Failed to update quantity');
      setSnackbarVisible(true);
    }
  };

  const handleRemoveItem = async (productId: number) => {
    if (!phone) return;
    try {
      await updateCartItemApi(phone, productId, 0);
      setSnackbarText('Item removed from cart');
      setSnackbarVisible(true);
      await loadCart();
    } catch (e) {
      console.error('removeCart error', e);
      setSnackbarText('Failed to remove item');
      setSnackbarVisible(true);
    }
  };

  const handleCheckout = async () => {
    if (!phone) {
      setSnackbarText('Please login to checkout');
      setSnackbarVisible(true);
      return;
    }

    if (items.length === 0) {
      setSnackbarText('Cart is empty');
      setSnackbarVisible(true);
      return;
    }

    // Get shopId from first cart item's product
    // Note: In a real app, you'd want to ensure all items are from the same shop
    const firstItem = items[0];
    if (!firstItem.product) {
      setSnackbarText('Invalid cart item');
      setSnackbarVisible(true);
      return;
    }

    // Get shopId from product (backend returns it as product.shop.id or product.shopId)
    const shopId = firstItem.product.shopId || firstItem.product.shop?.id;
    if (!shopId) {
      setSnackbarText('Unable to determine shop. Please try again.');
      setSnackbarVisible(true);
      return;
    }

    // Verify all items are from the same shop
    const allSameShop = items.every(item => {
      const itemShopId = item.product?.shopId || item.product?.shop?.id;
      return itemShopId === shopId;
    });
    if (!allSameShop) {
      setSnackbarText('Cart contains items from different shops. Please order from one shop at a time.');
      setSnackbarVisible(true);
      return;
    }

    // Check if address is selected
    if (!selectedAddress) {
      setSnackbarText('Add a delivery address before checkout.');
      setSnackbarVisible(true);
      return;
    }

    try {
      setLoading(true);
      const response = await createOrderApi(phone, shopId, selectedAddress.id);
      
      setSnackbarText('Order placed successfully!');
      setSnackbarVisible(true);
      
      // Reload cart (should be empty now)
      await loadCart();
      
      // Navigate to orders page after a short delay
      setTimeout(() => {
        router.push('/(customer)/orders');
      }, 1500);
    } catch (e: any) {
      console.error('checkout error', e);
      const errorMessage = e?.message || 'Failed to place order';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
        <Text style={styles.loadingText}>Loading cart...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Shopping Cart</Text>

      {items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Your cart is empty
          </Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Delivery Address Section */}
          <View style={styles.addressSection}>
            <Text variant="titleSmall" style={styles.addressSectionTitle}>
              Delivery Address
            </Text>
            {addressLoading ? (
              <View style={styles.addressLoadingContainer}>
                <ActivityIndicator size="small" color={appTheme.colors.primary} />
                <Text style={styles.addressLoadingText}>Loading address...</Text>
              </View>
            ) : selectedAddress ? (
              <Card style={styles.addressCard} mode="elevated" elevation={1}>
                <Card.Content style={styles.addressCardContent}>
                  <View style={styles.addressCardHeader}>
                    <Text variant="titleMedium" style={styles.addressLabel}>
                      {selectedAddress.label}
                    </Text>
                    {selectedAddress.isDefault && (
                      <Chip style={styles.defaultChip} textStyle={styles.defaultChipText}>
                        Default
                      </Chip>
                    )}
                  </View>
                  <Text variant="bodyMedium" style={styles.addressText}>
                    {selectedAddress.line1}
                  </Text>
                  {selectedAddress.line2 && (
                    <Text variant="bodyMedium" style={styles.addressText}>
                      {selectedAddress.line2}
                    </Text>
                  )}
                  <Text variant="bodyMedium" style={styles.addressText}>
                    {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.pincode}
                  </Text>
                  <Button
                    mode="text"
                    onPress={() => router.push('/(customer)/addresses')}
                    style={styles.changeAddressButton}
                    textColor={appTheme.colors.primary}
                  >
                    Change
                  </Button>
                </Card.Content>
              </Card>
            ) : (
              <Card style={styles.addressCard} mode="elevated" elevation={1}>
                <Card.Content style={styles.addressCardContent}>
                  <Text variant="bodyMedium" style={styles.noAddressText}>
                    No delivery address. Please add one in My Addresses.
                  </Text>
                  <Button
                    mode="contained"
                    onPress={() => router.push('/(customer)/addresses')}
                    style={styles.addAddressButton}
                  >
                    Add Address
                  </Button>
                </Card.Content>
              </Card>
            )}
          </View>

          {/* Cart Items List */}
          {items.map((item) => {
            const productPrice = item.product?.price || 0;
            const lineTotal = productPrice * item.quantity;
            return (
              <View key={item.id} style={styles.cartItem}>
                <View style={styles.cartItemContent}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.product?.name || 'Unknown Product'}
                    </Text>
                    <View style={styles.itemDetails}>
                      <Text style={styles.itemPrice}>
                        ₹{productPrice}
                      </Text>
                      <Text style={styles.itemQuantity}>
                        × {item.quantity}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.itemActions}>
                    <View style={styles.quantityControls}>
                      <IconButton
                        icon={item.quantity === 1 ? "delete" : "minus"}
                        size={20}
                        iconColor={item.quantity === 1 ? appTheme.colors.error : appTheme.colors.textSecondary}
                        onPress={() => {
                          if (item.quantity === 1) {
                            handleRemoveItem(item.product!.id);
                          } else {
                            handleChangeQty(item.product!.id, item.quantity - 1);
                          }
                        }}
                      />
                      <Text style={styles.quantityText}>{item.quantity}</Text>
                      <IconButton
                        icon="plus"
                        size={20}
                        iconColor={appTheme.colors.primary}
                        onPress={() => handleChangeQty(item.product!.id, item.quantity + 1)}
                      />
                    </View>
                    <Text style={styles.itemTotal}>
                      ₹{lineTotal}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          {/* Summary Section */}
          <View style={styles.totalCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                Total:
              </Text>
              <Text style={styles.totalAmount}>
                ₹{total}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* Checkout Button */}
      {items.length > 0 && (
        <View 
          style={[
            styles.buttonContainer,
            { paddingBottom: Math.max(insets.bottom, appTheme.spacing.lg) }
          ]}
        >
          <Button
            mode="contained"
            onPress={handleCheckout}
            style={styles.checkoutButton}
            contentStyle={styles.checkoutButtonContent}
            labelStyle={styles.checkoutButtonLabel}
          >
            Proceed to Checkout
          </Button>
        </View>
      )}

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
    backgroundColor: appTheme.colors.background,
    paddingHorizontal: appTheme.spacing.lg,
    paddingTop: appTheme.spacing.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: appTheme.colors.textPrimary,
    marginBottom: appTheme.spacing.lg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: appTheme.spacing.xl,
  },
  emptyCard: {
    marginTop: appTheme.spacing.xxl,
    backgroundColor: appTheme.colors.card,
    borderRadius: appTheme.radius.lg,
    padding: appTheme.spacing.xl,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyText: {
    textAlign: 'center',
    color: appTheme.colors.textSecondary,
    fontSize: 14,
  },
  cartItem: {
    marginBottom: appTheme.spacing.md,
    backgroundColor: appTheme.colors.card,
    borderRadius: appTheme.radius.lg,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cartItemContent: {
    padding: appTheme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
    marginBottom: appTheme.spacing.xs,
  },
  itemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appTheme.spacing.sm,
  },
  itemPrice: {
    fontSize: 14,
    color: appTheme.colors.textSecondary,
  },
  itemQuantity: {
    fontSize: 14,
    color: appTheme.colors.textSecondary,
  },
  itemTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: appTheme.colors.textPrimary,
  },
  totalCard: {
    marginTop: appTheme.spacing.lg,
    marginBottom: appTheme.spacing.sm,
    backgroundColor: '#E3F2FD', // Light blue background
    borderRadius: appTheme.radius.lg,
    padding: appTheme.spacing.lg,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: appTheme.colors.primary,
  },
  buttonContainer: {
    paddingHorizontal: appTheme.spacing.lg,
    paddingTop: appTheme.spacing.md,
    backgroundColor: appTheme.colors.background,
    borderTopWidth: 1,
    borderTopColor: appTheme.colors.borderSubtle,
  },
  checkoutButton: {
    borderRadius: appTheme.radius.pill,
    backgroundColor: appTheme.colors.primary,
    elevation: 0,
  },
  checkoutButtonContent: {
    paddingVertical: appTheme.spacing.sm,
  },
  checkoutButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: appTheme.spacing.md,
    color: appTheme.colors.textSecondary,
    fontSize: 14,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appTheme.spacing.md,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appTheme.spacing.xs,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
    minWidth: 30,
    textAlign: 'center',
  },
  addressSection: {
    marginBottom: appTheme.spacing.lg,
  },
  addressSectionTitle: {
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
    marginBottom: appTheme.spacing.sm,
  },
  addressLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appTheme.spacing.sm,
    paddingVertical: appTheme.spacing.md,
  },
  addressLoadingText: {
    color: appTheme.colors.textSecondary,
    fontSize: 14,
  },
  addressCard: {
    borderRadius: appTheme.radius.lg,
    backgroundColor: appTheme.colors.card,
  },
  addressCardContent: {
    padding: appTheme.spacing.md,
  },
  addressCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appTheme.spacing.xs,
  },
  addressLabel: {
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
  },
  defaultChip: {
    backgroundColor: appTheme.colors.primary,
    height: 22,
  },
  defaultChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addressText: {
    color: appTheme.colors.textPrimary,
    fontSize: 14,
    marginBottom: appTheme.spacing.xs,
  },
  changeAddressButton: {
    marginTop: appTheme.spacing.sm,
    alignSelf: 'flex-start',
  },
  noAddressText: {
    color: appTheme.colors.textSecondary,
    marginBottom: appTheme.spacing.md,
    fontSize: 14,
  },
  addAddressButton: {
    borderRadius: appTheme.radius.pill,
    backgroundColor: appTheme.colors.primary,
  },
});

