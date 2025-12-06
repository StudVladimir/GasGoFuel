import { NavigationContainer } from '@react-navigation/native';
import RoutePlanner from './components/RoutePlanner';
import { AuthScreen, ProfileScreen, SearchHistoryScreen } from './pages';
import Toast from 'react-native-toast-message';
import { createStackNavigator } from "@react-navigation/stack";
import { RootStackParamList } from './types';
import { AuthProvider } from './contexts/AuthContext';
import AppHeader from './components/AppHeader';

/**
 * Main App component with authentication context and navigation
 */
export default function App() {
  const Stack = createStackNavigator<RootStackParamList>();

  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            header: () => <AppHeader />,
          }}
        >
          <Stack.Screen
            name="Home"
            component={RoutePlanner}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
          />
          <Stack.Screen
            name="Authentication"
            component={AuthScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SearchHistory"
            component={SearchHistoryScreen}
          />
        </Stack.Navigator>
      </NavigationContainer>
      <Toast />
    </AuthProvider>
  )
}
