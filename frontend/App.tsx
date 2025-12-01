import { NavigationContainer } from '@react-navigation/native';
import RoutePlanner from './components/RoutePlanner';
import { AuthScreen } from './pages';
import Toast from 'react-native-toast-message';
import { createStackNavigator } from "@react-navigation/stack";
import { RootStackParamList } from './types';

/**
 * Main App component - minimal wrapper around RoutePlanner
 * This allows RoutePlanner to be reused as a standalone component if needed
 */
export default function App() {
  // Create the stack navigator
  const Stack = createStackNavigator<RootStackParamList>();

  return (
    <>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen 
            name="Home" 
            component={RoutePlanner} 
            options={{ headerShown: false }} // optional: hide header
          />
          <Stack.Screen 
            name="Authentication" 
            component={AuthScreen} 
          />
        </Stack.Navigator>
      </NavigationContainer>
      <Toast />
    </>
  )
}
