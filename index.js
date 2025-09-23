// Expo framework import - Provides registerRootComponent for app initialization
import { registerRootComponent } from 'expo';
// React core import - Provides the component framework for building UI components
import React from 'react';
// Main App component import - The root component of the application
import App from './App';
// ErrorBoundary component import - Catches errors and displays fallback UI
import ErrorBoundary from './ErrorBoundary';

// Log app startup for debugging purposes
console.log('🚀 StudyCalendar app starting...');

// AppWithErrorBoundary component - Wraps the main App component with error handling
// This ensures that if the App component crashes, the ErrorBoundary will catch it
// and display a user-friendly error message instead of a blank screen
const AppWithErrorBoundary = () => (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// registerRootComponent - Registers the root component with Expo/React Native
// This function calls AppRegistry.registerComponent('main', () => App) internally
// It ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately for React Native
registerRootComponent(AppWithErrorBoundary);
