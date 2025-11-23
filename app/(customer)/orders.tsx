import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, Card, Chip, ActivityIndicator, Snackbar } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { getOrdersByPhone, Order } from '../../lib/api';
import { appTheme } from '../../theme';

const { colors, spacing, radius } = appTheme;

// Order type based on API response
type OrderType = Order;

const getStatusColor = (status: string): string => {
  const upperStatus = status.toUpperCase();
  switch (upperStatus) {
    case 'DELIVERED':
      return colors.success;
    case 'OUT_FOR_DELIVERY':
      return colors.info;
    case 'PREPARING':
      return colors.warning;
    case 'PENDING':
    case 'CONFIRMED':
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

const formatItemsList = (items: OrderType['items']): string => {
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

export default function OrdersScreen() {
  const { phone } = useAuth();
  const [orders, setOrders] = useState<OrderType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  const loadOrders = async () => {
    if (!phone) {
      setLoading(false);
      return;
    }

    try {
      const fetchedOrders = await getOrdersByPhone(phone);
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
      <Text style={styles.title}>My Orders</Text>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No orders yet. Place your first order from Home.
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
                <View style={styles.orderHeaderRow}>
                  <Text variant="titleMedium" style={styles.shopName}>
                    {order.shop?.name || `Order #${order.id}`}
                  </Text>
                  <Chip
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(order.status) },
                    ]}
                    textStyle={styles.statusText}
                  >
                    {formatStatusLabel(order.status)}
                  </Chip>
                </View>

                <Text variant="bodySmall" style={styles.dateText}>
                  {formatDate(order.createdAt)}
                </Text>

                <View style={styles.itemsRow}>
                  <Text variant="bodyMedium" style={styles.itemsText}>
                    {formatItemsList(order.items)}
                  </Text>
                </View>

                <View style={styles.separator} />

                <View style={styles.amountRow}>
                  <Text variant="bodyMedium" style={styles.amountLabel}>
                    Total:
                  </Text>
                  <Text variant="titleLarge" style={styles.amountValue}>
                    ₹{order.totalAmount.toFixed(2)}
                  </Text>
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
  orderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  shopName: {
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    height: 28,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dateText: {
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    fontSize: 13,
  },
  itemsRow: {
    marginBottom: spacing.sm,
  },
  itemsText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginVertical: spacing.sm,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
});

