import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { appTheme } from '../../theme';

// TODO: Replace with real API data or AsyncStorage
// Mock address data structure:
// {
//   id: string,
//   label: string,        // e.g., "Home", "Work"
//   line1: string,        // Street address
//   line2?: string,       // Optional apartment, building, etc.
//   city: string,
//   state: string,
//   pincode: string,
//   isDefault?: boolean
// }
const mockAddresses = [
  {
    id: '1',
    label: 'Home',
    line1: '123 Main Street',
    line2: 'Apartment 4B',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    isDefault: true,
  },
  {
    id: '2',
    label: 'Work',
    line1: '456 Business Park',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400070',
    isDefault: false,
  },
];

export default function ProfileScreen() {
  const { phone, logout } = useAuth();

  const handleLogout = () => {
    logout();
    // Navigation will be handled by app/index.tsx redirect logic
    // The logout() function sets isAuthenticated to false,
    // which triggers app/index.tsx to redirect to /(auth)/login
  };

  const handleAddAddress = () => {
    router.push('/(customer)/addresses');
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
      >
        <Text variant="headlineSmall" style={styles.sectionTitle}>
          Profile
        </Text>

        {/* Phone Number Section */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Phone Number</Text>
          <Text style={styles.cardSubtitle}>
            {phone || 'Not available'}
          </Text>
        </View>

        {/* Saved Addresses Section */}
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Saved Addresses</Text>
          <TouchableOpacity onPress={handleAddAddress}>
            <Text style={styles.addNewText}>+ Add New</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={handleAddAddress} style={styles.viewAllButton}>
          <Text style={styles.viewAllText}>View All Addresses →</Text>
        </TouchableOpacity>

        {mockAddresses.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardSubtitle}>
              No saved addresses yet
            </Text>
          </View>
        ) : (
          mockAddresses.map((address) => (
            <View key={address.id} style={styles.card}>
              <View style={styles.headerRow}>
                <Text style={styles.cardTitle}>{address.label}</Text>
                {address.isDefault && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
              <Text style={styles.cardSubtitle}>{address.line1}</Text>
              {address.line2 && (
                <Text style={styles.cardSubtitle}>{address.line2}</Text>
              )}
              <Text style={styles.cardSubtitle}>
                {address.city}, {address.state} - {address.pincode}
              </Text>
            </View>
          ))
        )}

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text>🚪</Text>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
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
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: appTheme.colors.textPrimary,
    marginBottom: appTheme.spacing.md,
  },
  card: {
    backgroundColor: appTheme.colors.card,
    borderRadius: appTheme.radius.lg,
    padding: appTheme.spacing.lg,
    marginBottom: appTheme.spacing.lg,

    // remove heavy border
    borderWidth: 0,

    // subtle shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,

    // subtle elevation for Android
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: appTheme.colors.textPrimary,
    marginBottom: appTheme.spacing.xs,
  },
  cardSubtitle: {
    fontSize: 14,
    color: appTheme.colors.textSecondary,
    marginTop: appTheme.spacing.xs,
    lineHeight: 20,
  },
  defaultBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: appTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appTheme.radius.pill,
    backgroundColor: appTheme.colors.primary,
    marginTop: appTheme.spacing.sm,
  },
  defaultBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: appTheme.spacing.md,
  },
  addNewText: {
    fontSize: 14,
    fontWeight: '600',
    color: appTheme.colors.primary,
  },
  logoutButton: {
    marginTop: appTheme.spacing.xl,
    marginBottom: appTheme.spacing.xl,
    paddingVertical: appTheme.spacing.md,
    borderRadius: appTheme.radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 44, 0.4)', // lighter border instead of strong red
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: appTheme.spacing.sm,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: appTheme.colors.primary,
  },
  viewAllButton: {
    marginTop: appTheme.spacing.sm,
    marginBottom: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: appTheme.colors.primary,
  },
});

