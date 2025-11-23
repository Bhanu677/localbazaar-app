import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Card, Text, Button, Chip, ActivityIndicator, Snackbar } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { getShopOrders, updateOrderStatusApi, ShopOrder } from '../../lib/api';
import { appTheme } from '../../theme';

const { colors, spacing, radius } = appTheme;

const getStatusColor = (status: string): string => {
  const upperStatus = status.toUpperCase();
  switch (upperStatus) {
    case 'DELIVERED':
      return colors.success;
    case 'OUT_FOR_DELIVERY':
      return colors.info;
    case 'PREPARING':
    case 'CONFIRMED':
      return colors.warning;
    case 'PENDING':
      return colors.secondary;
    case 'CANCELLED':
      return colors.error;
    default:
      return colors.textSecondary;
  }
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatStatusLabel = (status: string): string => {
  return status.replace(/_/g, ' ');
};

const formatItemsList = (items: ShopOrder['items']): string => {
  if (items.length === 0) return 'No items';
  
  const itemNames = items
    .filter(item => item.product)
    .map(item => item.product!.name)
    .slice(0, 2);
  
  if (items.length <= 2) {
    return itemNames.join(', ');
  }
  
  const remaining = items.length - 2;
  return `${itemNames.join(', ')} + ${remaining} more`;
};

export default function ShopkeeperOrdersScreen() {
  const { phone, role } = useAuth();
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  const loadOrders = async () => {
    if (!phone) {
      setLoading(false);
      setSnackbarText('Phone number not found. Please login again.');
      setSnackbarVisible(true);
      return;
    }

    if (role !== 'shopkeeper') {
      setLoading(false);
      setSnackbarText('Only shopkeepers can view shop orders.');
      setSnackbarVisible(true);
      return;
    }

    try {
      const fetchedOrders = await getShopOrders(phone);
      setOrders(fetchedOrders);
    } catch (e: any) {
      console.error('loadOrders error', e);
      const errorMessage = e?.message || 'Failed to load orders';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [phone]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const handleUpdateStatus = async (orderId: number, newStatus: string) => {
    if (!phone) {
      setSnackbarText('Phone number not found');
      setSnackbarVisible(true);
      return;
    }

    try {
      setUpdatingId(orderId);
      await updateOrderStatusApi(phone, orderId, newStatus);
      setSnackbarText(`Order status updated to ${formatStatusLabel(newStatus)}`);
      setSnackbarVisible(true);
      // Reload orders after update
      await loadOrders();
    } catch (e: any) {
      console.error('updateOrderStatus error', e);
      const errorMessage = e?.message || 'Failed to update order status';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Orders</Text>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No orders yet. Orders will appear here when customers place them.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {orders.map((order) => (
            <Card key={order.id} style={styles.orderCard} mode="elevated" elevation={2}>
              <Card.Content>
                <View style={styles.orderHeader}>
                  <View style={styles.orderInfo}>
                    <Text variant="titleMedium" style={styles.shopName}>
                      {order.shop?.name || 'My Shop Order'}
                    </Text>
                    <Text variant="bodySmall" style={styles.dateText}>
                      {formatDate(order.createdAt)}
                    </Text>
                    <Text variant="bodySmall" style={styles.itemsText}>
                      {formatItemsList(order.items)}
                    </Text>
                  </View>
                  <Chip
                    style={[
                      styles.statusChip,
                      { backgroundColor: getStatusColor(order.status) },
                    ]}
                    textStyle={styles.statusText}
                  >
                    {formatStatusLabel(order.status)}
                  </Chip>
                </View>

                <View style={styles.amountRow}>
                  <Text variant="bodyMedium" style={styles.amountLabel}>
                    Total:
                  </Text>
                  <Text variant="titleLarge" style={styles.amountValue}>
                    ₹{order.totalAmount.toFixed(2)}
                  </Text>
                </View>

                <View style={styles.separator} />

                <View style={styles.actions}>
                  {order.status === 'PENDING' && (
                    <Button
                      mode="contained"
                      onPress={() => handleUpdateStatus(order.id, 'CONFIRMED')}
                      style={styles.actionButton}
                      loading={updatingId === order.id}
                      disabled={updatingId === order.id}
                    >
                      Accept
                    </Button>
                  )}
                  {order.status === 'PENDING' || order.status === 'CONFIRMED' ? (
                    <Button
                      mode="contained"
                      onPress={() => handleUpdateStatus(order.id, 'OUT_FOR_DELIVERY')}
                      style={styles.actionButton}
                      loading={updatingId === order.id}
                      disabled={updatingId === order.id}
                    >
                      Out for Delivery
                    </Button>
                  ) : null}
                  {order.status === 'OUT_FOR_DELIVERY' && (
                    <Button
                      mode="contained"
                      onPress={() => handleUpdateStatus(order.id, 'DELIVERED')}
                      style={styles.actionButton}
                      loading={updatingId === order.id}
                      disabled={updatingId === order.id}
                    >
                      Delivered
                    </Button>
                  )}
                  {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                    <Button
                      mode="outlined"
                      onPress={() => handleUpdateStatus(order.id, 'CANCELLED')}
                      style={styles.actionButton}
                      loading={updatingId === order.id}
                      disabled={updatingId === order.id}
                      textColor={colors.error}
                    >
                      Cancel
                    </Button>
                  )}
                </View>
              </Card.Content>
            </Card>
          ))}
        </ScrollView>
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
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 16,
    paddingHorizontal: spacing.xl,
  },
  orderCard: {
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  orderInfo: {
    flex: 1,
    marginRight: spacing.sm,
  },
  shopName: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dateText: {
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    fontSize: 13,
  },
  itemsText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  statusChip: {
    height: 28,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  amountLabel: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  amountValue: {
    fontWeight: '700',
    color: colors.primary,
    fontSize: 20,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionButton: {
    flex: 1,
    minWidth: 120,
    borderRadius: radius.pill,
  },
});

