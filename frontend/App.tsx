import React from 'react';
import RoutePlanner from './components/RoutePlanner';

/**
 * Main App component - minimal wrapper around RoutePlanner
 * This allows RoutePlanner to be reused as a standalone component if needed
 */
export default function App() {
  return <RoutePlanner />;
}