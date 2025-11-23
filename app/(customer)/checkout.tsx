import { View, StyleSheet } from 'react-native';
import { Card, Text, Button, RadioButton } from 'react-native-paper';
import { useState } from 'react';
import { router } from 'expo-router';

export default function CheckoutScreen() {
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD'>('UPI');

  const handlePlaceOrder = () => {
    alert('Order placed successfully!');
    router.replace('/(customer)/orders');
  };

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.title}>
        Checkout
      </Text>

      <Card style={styles.section}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Delivery Address
          </Text>
          <Text variant="bodyMedium">
            123 Main Street{'\n'}
            City, State - 123456
          </Text>
        </Card.Content>
      </Card>

      <Card style={styles.section}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Payment Method
          </Text>
          <RadioButton.Group
            onValueChange={(value) => setPaymentMethod(value as 'UPI' | 'COD')}
            value={paymentMethod}
          >
            <View style={styles.radioRow}>
              <RadioButton value="UPI" />
              <Text>UPI</Text>
            </View>
            <View style={styles.radioRow}>
              <RadioButton value="COD" />
              <Text>Cash on Delivery</Text>
            </View>
          </RadioButton.Group>
        </Card.Content>
      </Card>

      <Card style={styles.totalCard}>
        <Card.Content>
          <View style={styles.totalRow}>
            <Text variant="titleLarge">Total:</Text>
            <Text variant="titleLarge" style={styles.totalAmount}>
              ₹500
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Button
        mode="contained"
        onPress={handlePlaceOrder}
        style={styles.placeOrderButton}
      >
        Place Order
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F5F5F5',
  },
  title: {
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginBottom: 12,
    fontWeight: 'bold',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalCard: {
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: '#E3F2FD',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalAmount: {
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  placeOrderButton: {
    marginTop: 8,
  },
});

