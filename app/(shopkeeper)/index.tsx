import { View, StyleSheet } from 'react-native';
import { Card, Text, Button } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

export default function ShopkeeperDashboard() {
  const { phone } = useAuth();

  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.welcome}>
        Welcome, Shopkeeper! 👋
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        Manage your shop from here
      </Text>

      <View style={styles.stats}>
        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.statLabel}>
              Today's Orders
            </Text>
            <Text variant="headlineMedium" style={styles.statValue}>
              12
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.statLabel}>
              Today's Revenue
            </Text>
            <Text variant="headlineMedium" style={styles.statValue}>
              ₹5,400
            </Text>
          </Card.Content>
        </Card>
      </View>

      <Card style={styles.quickActions}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Quick Actions
          </Text>
          <Button
            mode="contained"
            onPress={() => router.push('/(shopkeeper)/products')}
            style={styles.actionButton}
            icon="package-variant"
          >
            Manage Products
          </Button>
          <Button
            mode="outlined"
            onPress={() => router.push('/(shopkeeper)/orders')}
            style={styles.actionButton}
            icon="clipboard-list"
          >
            View Orders
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F5F5F5',
  },
  welcome: {
    marginBottom: 8,
  },
  subtitle: {
    marginBottom: 24,
    color: '#666',
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#E3F2FD',
  },
  statLabel: {
    marginBottom: 8,
    color: '#666',
  },
  statValue: {
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  quickActions: {
    marginTop: 16,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  actionButton: {
    marginBottom: 12,
  },
});

