import { Stack } from 'expo-router';
import { Appbar } from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';

export default function ShopkeeperLayout() {
  const { logout } = useAuth();

  return (
    <Stack
      screenOptions={{
        header: ({ route, navigation }) => (
          <Appbar.Header>
            <Appbar.Content title={route.name === 'index' ? 'Dashboard' : route.name} />
            {navigation.canGoBack() && (
              <Appbar.BackAction onPress={() => navigation.goBack()} />
            )}
            <Appbar.Action icon="logout" onPress={logout} />
          </Appbar.Header>
        ),
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="products" />
      <Stack.Screen name="products/add" />
      <Stack.Screen name="products/[id]" />
      <Stack.Screen name="orders" />
    </Stack>
  );
}

