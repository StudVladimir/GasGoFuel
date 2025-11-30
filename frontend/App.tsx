import RoutePlanner from './components/RoutePlanner';
import { AuthScreen, HomeScreen } from './pages';
import { RootStackParamList } from './utils/types.';

/**
 * Main App component - minimal wrapper around RoutePlanner
 * This allows RoutePlanner to be reused as a standalone component if needed
 */
export default function App() {
  return <RoutePlanner />;
}
