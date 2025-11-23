import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, Alert } from 'react-native';
import {
  Text,
  Card,
  TextInput,
  Button,
  Switch,
  ActivityIndicator,
  Snackbar,
  Chip,
} from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { getAddresses, createAddress, updateAddress, deleteAddress, Address } from '../../lib/api';
import { appTheme } from '../../theme';

const { colors, spacing, radius } = appTheme;

export default function AddressesScreen() {
  const { phone } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = useState('');

  // Add form state
  const [showForm, setShowForm] = useState(false);
  const [formLabel, setFormLabel] = useState('');
  const [formLine1, setFormLine1] = useState('');
  const [formLine2, setFormLine2] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formPincode, setFormPincode] = useState('');
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editLine1, setEditLine1] = useState('');
  const [editLine2, setEditLine2] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editPincode, setEditPincode] = useState('');
  const [editIsDefault, setEditIsDefault] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadAddresses = async () => {
    if (!phone) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      console.log('Loading addresses for phone:', phone);
      const fetchedAddresses = await getAddresses(phone);
      console.log('Fetched addresses:', fetchedAddresses);
      setAddresses(fetchedAddresses || []);
    } catch (e: any) {
      console.error('loadAddresses error:', e);
      console.error('Error details:', JSON.stringify(e, null, 2));
      
      // Provide more specific error messages
      let errorMessage = 'Failed to load addresses';
      if (e?.status === 404 || e?.message?.includes('User not found')) {
        errorMessage = 'User not found. Please login again to create your account.';
      } else if (e?.message?.includes('Network') || e?.message?.includes('fetch')) {
        errorMessage = 'Cannot connect to server. Make sure backend is running.';
      } else if (e?.message) {
        errorMessage = e.message;
      }
      
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
      // Set empty array on error so UI doesn't break
      setAddresses([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, [phone]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAddresses();
  };

  const resetForm = () => {
    setFormLabel('');
    setFormLine1('');
    setFormLine2('');
    setFormCity('');
    setFormState('');
    setFormPincode('');
    setFormIsDefault(false);
    setShowForm(false);
  };

  const handleSaveAddress = async () => {
    if (!phone) {
      setSnackbarText('Phone number not found');
      setSnackbarVisible(true);
      return;
    }

    if (!formLabel || !formLine1 || !formCity || !formState || !formPincode) {
      setSnackbarText('Please fill all required fields');
      setSnackbarVisible(true);
      return;
    }

    try {
      setSaving(true);
      console.log('Creating address with data:', {
        phone,
        label: formLabel,
        line1: formLine1,
        line2: formLine2 || null,
        city: formCity,
        state: formState,
        pincode: formPincode,
        isDefault: formIsDefault,
      });

      const response = await createAddress(phone, {
        label: formLabel,
        line1: formLine1,
        line2: formLine2 || null,
        city: formCity,
        state: formState,
        pincode: formPincode,
        isDefault: formIsDefault,
      });

      console.log('Address created successfully:', response);

      setSnackbarText('Address saved successfully');
      setSnackbarVisible(true);
      resetForm();
      
      // Reload addresses after successful creation
      // Wrap in try-catch so reload errors don't affect the success message
      try {
        await loadAddresses();
      } catch (reloadError: any) {
        console.error('Error reloading addresses after create:', reloadError);
        // Don't show error to user - address was created successfully
        // The error will be shown by loadAddresses itself if needed
      }
    } catch (e: any) {
      console.error('createAddress error:', e);
      console.error('Error details:', JSON.stringify(e, null, 2));
      
      // Provide more specific error messages
      let errorMessage = 'Failed to save address';
      if (e?.status === 404) {
        errorMessage = 'User not found. Please login again.';
      } else if (e?.message) {
        errorMessage = e.message;
      }
      
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: number) => {
    if (!phone) return;

    try {
      await updateAddress(phone, id, { isDefault: true });
      setSnackbarText('Default address updated');
      setSnackbarVisible(true);
      await loadAddresses();
    } catch (e: any) {
      console.error('updateAddress error', e);
      const errorMessage = e?.message || 'Failed to update address';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    }
  };

  const handleDelete = async (id: number) => {
    if (!phone) return;

    Alert.alert(
      'Delete Address',
      'Are you sure you want to delete this address?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAddress(phone, id);
              setSnackbarText('Address deleted');
              setSnackbarVisible(true);
              await loadAddresses();
            } catch (e: any) {
              console.error('deleteAddress error', e);
              const errorMessage = e?.message || 'Failed to delete address';
              setSnackbarText(errorMessage);
              setSnackbarVisible(true);
            }
          },
        },
      ]
    );
  };

  const handleStartEdit = (address: Address) => {
    setEditingId(address.id);
    setEditLabel(address.label);
    setEditLine1(address.line1);
    setEditLine2(address.line2 || '');
    setEditCity(address.city);
    setEditState(address.state);
    setEditPincode(address.pincode);
    setEditIsDefault(address.isDefault);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditLabel('');
    setEditLine1('');
    setEditLine2('');
    setEditCity('');
    setEditState('');
    setEditPincode('');
    setEditIsDefault(false);
  };

  const handleSaveEdit = async () => {
    if (!phone || !editingId) {
      setSnackbarText('Phone number or address ID not found');
      setSnackbarVisible(true);
      return;
    }

    if (!editLabel || !editLine1 || !editCity || !editState || !editPincode) {
      setSnackbarText('Please fill all required fields');
      setSnackbarVisible(true);
      return;
    }

    try {
      setSavingEdit(true);
      await updateAddress(phone, editingId, {
        label: editLabel,
        line1: editLine1,
        line2: editLine2 || null,
        city: editCity,
        state: editState,
        pincode: editPincode,
        isDefault: editIsDefault,
      });

      setSnackbarText('Address updated');
      setSnackbarVisible(true);
      handleCancelEdit();
      await loadAddresses();
    } catch (e: any) {
      console.error('updateAddress error', e);
      const errorMessage = e?.message || 'Failed to update address';
      setSnackbarText(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading addresses...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Addresses</Text>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Add New Address Form */}
        {showForm ? (
          <Card style={styles.formCard} mode="elevated" elevation={2}>
            <Card.Content>
              <Text variant="titleMedium" style={styles.formTitle}>
                Add New Address
              </Text>

              <TextInput
                label="Label (e.g., Home, Work)"
                value={formLabel}
                onChangeText={setFormLabel}
                mode="outlined"
                style={styles.input}
              />

              <TextInput
                label="Address Line 1 *"
                value={formLine1}
                onChangeText={setFormLine1}
                mode="outlined"
                style={styles.input}
              />

              <TextInput
                label="Address Line 2 (Optional)"
                value={formLine2}
                onChangeText={setFormLine2}
                mode="outlined"
                style={styles.input}
              />

              <View style={styles.row}>
                <TextInput
                  label="City *"
                  value={formCity}
                  onChangeText={setFormCity}
                  mode="outlined"
                  style={[styles.input, styles.halfInput]}
                />
                <TextInput
                  label="State *"
                  value={formState}
                  onChangeText={setFormState}
                  mode="outlined"
                  style={[styles.input, styles.halfInput]}
                />
              </View>

              <TextInput
                label="Pincode *"
                value={formPincode}
                onChangeText={setFormPincode}
                mode="outlined"
                keyboardType="numeric"
                style={styles.input}
              />

              <View style={styles.switchRow}>
                <Text variant="bodyMedium">Set as default address</Text>
                <Switch value={formIsDefault} onValueChange={setFormIsDefault} />
              </View>

              <View style={styles.formActions}>
                <Button
                  mode="outlined"
                  onPress={resetForm}
                  style={styles.formButton}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleSaveAddress}
                  style={styles.formButton}
                  loading={saving}
                  disabled={saving}
                >
                  Save Address
                </Button>
              </View>
            </Card.Content>
          </Card>
        ) : (
          <Button
            mode="contained"
            onPress={() => setShowForm(true)}
            style={styles.addButton}
            icon="plus"
          >
            Add New Address
          </Button>
        )}

        {/* Address List */}
        {addresses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No addresses saved yet. Add your first address to get started.
            </Text>
          </View>
        ) : (
          addresses.map((address) => (
            <View key={address.id}>
              <Card style={styles.addressCard} mode="elevated" elevation={2}>
                <Card.Content>
                  {editingId === address.id ? (
                    // Edit Form
                    <>
                      <Text variant="titleMedium" style={styles.formTitle}>
                        Edit Address
                      </Text>

                      <TextInput
                        label="Label (e.g., Home, Work)"
                        value={editLabel}
                        onChangeText={setEditLabel}
                        mode="outlined"
                        style={styles.input}
                      />

                      <TextInput
                        label="Address Line 1 *"
                        value={editLine1}
                        onChangeText={setEditLine1}
                        mode="outlined"
                        style={styles.input}
                      />

                      <TextInput
                        label="Address Line 2 (Optional)"
                        value={editLine2}
                        onChangeText={setEditLine2}
                        mode="outlined"
                        style={styles.input}
                      />

                      <View style={styles.row}>
                        <TextInput
                          label="City *"
                          value={editCity}
                          onChangeText={setEditCity}
                          mode="outlined"
                          style={[styles.input, styles.halfInput]}
                        />
                        <TextInput
                          label="State *"
                          value={editState}
                          onChangeText={setEditState}
                          mode="outlined"
                          style={[styles.input, styles.halfInput]}
                        />
                      </View>

                      <TextInput
                        label="Pincode *"
                        value={editPincode}
                        onChangeText={setEditPincode}
                        mode="outlined"
                        keyboardType="numeric"
                        style={styles.input}
                      />

                      <View style={styles.switchRow}>
                        <Text variant="bodyMedium">Set as default address</Text>
                        <Switch value={editIsDefault} onValueChange={setEditIsDefault} />
                      </View>

                      <View style={styles.formActions}>
                        <Button
                          mode="outlined"
                          onPress={handleCancelEdit}
                          style={styles.formButton}
                          disabled={savingEdit}
                        >
                          Cancel
                        </Button>
                        <Button
                          mode="contained"
                          onPress={handleSaveEdit}
                          style={styles.formButton}
                          loading={savingEdit}
                          disabled={savingEdit}
                        >
                          Save Changes
                        </Button>
                      </View>
                    </>
                  ) : (
                    // View Mode
                    <>
                      <View style={styles.addressHeader}>
                        <Text variant="titleMedium" style={styles.addressLabel}>
                          {address.label}
                        </Text>
                        {address.isDefault && (
                          <Chip style={styles.defaultChip} textStyle={styles.defaultChipText}>
                            Default
                          </Chip>
                        )}
                      </View>

                      <Text variant="bodyMedium" style={styles.addressText}>
                        {address.line1}
                      </Text>
                      {address.line2 && (
                        <Text variant="bodyMedium" style={styles.addressText}>
                          {address.line2}
                        </Text>
                      )}
                      <Text variant="bodyMedium" style={styles.addressText}>
                        {address.city}, {address.state} - {address.pincode}
                      </Text>

                      <View style={styles.addressActions}>
                        {!address.isDefault && (
                          <Button
                            mode="text"
                            onPress={() => handleSetDefault(address.id)}
                            style={styles.actionButton}
                          >
                            Set Default
                          </Button>
                        )}
                        <Button
                          mode="text"
                          onPress={() => handleStartEdit(address)}
                          style={styles.actionButton}
                        >
                          Edit
                        </Button>
                        <Button
                          mode="text"
                          onPress={() => handleDelete(address.id)}
                          style={[styles.actionButton, styles.deleteButton]}
                          textColor={colors.error}
                        >
                          Delete
                        </Button>
                      </View>
                    </>
                  )}
                </Card.Content>
              </Card>
            </View>
          ))
        )}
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
  addButton: {
    marginBottom: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  formCard: {
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  formTitle: {
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  input: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  formActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  formButton: {
    flex: 1,
    borderRadius: radius.pill,
  },
  emptyContainer: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 16,
    paddingHorizontal: spacing.xl,
  },
  addressCard: {
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addressLabel: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  defaultChip: {
    backgroundColor: colors.primary,
    height: 24,
  },
  defaultChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addressText: {
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    fontSize: 14,
  },
  addressActions: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  actionButton: {
    flex: 1,
  },
  deleteButton: {
    // Styled via textColor prop
  },
});

