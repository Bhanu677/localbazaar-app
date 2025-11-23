import { Stack } from 'expo-router';
import { Appbar } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';

export default function CustomerLayout() {
  const { logout } = useAuth();

  return (
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 250,
        header: ({ route, navigation }) => (
          <Appbar.Header>
            <Appbar.Content title={route.name === 'index' ? 'Home' : route.name} />
            {navigation.canGoBack() && (
              <Appbar.BackAction onPress={() => navigation.goBack()} />
            )}
            <Appbar.Action icon="logout" onPress={logout} />
          </Appbar.Header>
        ),
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="shop/[id]" />
      <Stack.Screen name="product/[id]" />
      <Stack.Screen name="cart" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="orders" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="addresses" />
    </Stack>
  );
}

