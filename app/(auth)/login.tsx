import { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Button, Card, RadioButton, Text, TextInput } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { requestOtp, verifyOtp, type UserRole as ApiUserRole } from '../../lib/api';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'customer' | 'shopkeeper'>('customer');
  const [otp, setOtp] = useState('');
  const [showOtp, setShowOtp] = useState(false);
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null);
  const { login } = useAuth();

  // Map local role to backend role format
  const mapRoleToApi = (localRole: 'customer' | 'shopkeeper'): ApiUserRole => {
    return localRole === 'customer' ? 'CUSTOMER' : 'SHOPKEEPER';
  };

  // Map backend role to local role format
  const mapRoleFromApi = (apiRole: ApiUserRole): 'customer' | 'shopkeeper' => {
    return apiRole === 'CUSTOMER' ? 'customer' : 'shopkeeper';
  };

  const handleRequestOtp = async () => {
    if (phone.length !== 10) {
      setPhoneError('Please enter a valid 10-digit phone number');
      return;
    }

    setIsRequestingOtp(true);
    setPhoneError(null);
    setOtpSentMessage(null);

    try {
      const response = await requestOtp(phone);
      // Success - show OTP sent message
      setOtpSentMessage('OTP sent (use 123456 for now)');
      setShowOtp(true);
    } catch (error: any) {
      console.error('Request OTP error:', error);
      setPhoneError(error?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setIsRequestingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      setOtpError('Please enter a valid 6-digit OTP');
      return;
    }

    setIsVerifying(true);
    setOtpError(null);

    try {
      const apiRole = mapRoleToApi(role);
      const response = await verifyOtp(phone, apiRole, otp);

      // TODO: Store token in AuthContext or AsyncStorage for future API calls
      // For now, we'll just store it in memory via AuthContext
      
      // Map backend role to local role
      const localRole = mapRoleFromApi(response.user.role);
      
      // Update auth state
      await login(phone, localRole);
      
      // Navigation will be handled by app/index.tsx based on auth state
      // But we can also navigate directly as a fallback
      const targetRoute = localRole === 'customer' ? '/(customer)' : '/(shopkeeper)';
      router.replace(targetRoute);
      
    } catch (error: any) {
      console.error('Verify OTP error:', error);
      setOtpError(error?.message || 'Invalid OTP, please try again');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="headlineMedium" style={styles.title}>
            LocalBazaar
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Login to continue
          </Text>

          {!showOtp ? (
            <>
              <TextInput
                label="Phone Number"
                value={phone}
                onChangeText={(text) => {
                  setPhone(text);
                  setPhoneError(null);
                }}
                keyboardType="phone-pad"
                mode="outlined"
                style={styles.input}
                maxLength={10}
                error={!!phoneError}
              />
              {phoneError && (
                <Text variant="bodySmall" style={styles.errorText}>
                  {phoneError}
                </Text>
              )}

              <Text variant="labelLarge" style={styles.roleLabel}>
                I am a:
              </Text>
              <RadioButton.Group
                onValueChange={(value) => setRole(value as 'customer' | 'shopkeeper')}
                value={role}
              >
                <View style={styles.radioRow}>
                  <RadioButton value="customer" />
                  <Text>Customer</Text>
                </View>
                <View style={styles.radioRow}>
                  <RadioButton value="shopkeeper" />
                  <Text>Shopkeeper</Text>
                </View>
              </RadioButton.Group>

              <Button
                mode="contained"
                onPress={handleRequestOtp}
                style={styles.button}
                disabled={phone.length !== 10 || isRequestingOtp}
                loading={isRequestingOtp}
              >
                {isRequestingOtp ? 'Sending...' : 'Request OTP'}
              </Button>
              {otpSentMessage && (
                <Text variant="bodySmall" style={styles.successText}>
                  {otpSentMessage}
                </Text>
              )}
            </>
          ) : (
            <>
              <Text variant="bodyMedium" style={styles.otpText}>
                OTP sent to <Text style={{ fontWeight: 'bold' }}>{phone}</Text>
              </Text>
              <TextInput
                label="Enter OTP"
                value={otp}
                onChangeText={(text) => {
                  setOtp(text);
                  setOtpError(null);
                }}
                keyboardType="number-pad"
                mode="outlined"
                style={styles.input}
                maxLength={6}
                error={!!otpError}
              />
              {otpError && (
                <Text variant="bodySmall" style={styles.errorText}>
                  {otpError}
                </Text>
              )}
              <Button
                mode="contained"
                onPress={handleVerifyOtp}
                style={styles.button}
                disabled={!otp || otp.length !== 6 || isVerifying}
                loading={isVerifying}
              >
                {isVerifying ? 'Verifying...' : 'Verify OTP'}
              </Button>
              <Button
                mode="text"
                onPress={() => {
                  setShowOtp(false);
                  setOtp('');
                  setOtpError(null);
                  setOtpSentMessage(null);
                }}
                style={styles.button}
              >
                Change Phone Number
              </Button>
            </>
          )}
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  card: {
    padding: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  input: {
    marginBottom: 16,
  },
  roleLabel: {
    marginTop: 8,
    marginBottom: 8,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  button: {
    marginTop: 16,
  },
  hint: {
    textAlign: 'center',
    marginTop: 8,
    color: '#666',
  },
  otpText: {
    textAlign: 'center',
    marginBottom: 16,
  },
  errorText: {
    color: '#F44336',
    marginTop: -12,
    marginBottom: 8,
    marginLeft: 4,
  },
  successText: {
    textAlign: 'center',
    marginTop: 8,
    color: '#4CAF50',
  },
});

