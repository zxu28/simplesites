// React core import - Provides the component framework for building UI components
import React from 'react';
// React Native UI components - View creates layout containers, Text renders text content,
// StyleSheet defines CSS-like styles for consistent theming
import { View, Text, StyleSheet } from 'react-native';

// ErrorBoundary class component - Catches JavaScript errors anywhere in the child component tree
// and displays a fallback UI instead of crashing the entire app
class ErrorBoundary extends React.Component {
  // Constructor - Initializes the component state
  constructor(props) {
    super(props);
    // State tracks whether an error occurred and stores the error details
    this.state = { hasError: false, error: null };
  }

  // getDerivedStateFromError - Static method called when an error is thrown in a child component
  // Updates state to trigger the error UI to be rendered
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  // componentDidCatch - Called after an error has been thrown by a descendant component
  // Used for logging error information and performing side effects
  componentDidCatch(error, errorInfo) {
    console.error('❌ ErrorBoundary caught an error:', error);
    console.error('❌ Error Info:', errorInfo);
  }

  // render method - Returns the UI based on current state
  render() {
    // If an error occurred, show the error UI instead of the child components
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>
            {this.state.error?.message || 'Unknown error occurred'}
          </Text>
          <Text style={styles.errorInstructions}>
            Please check the browser console for more details.
          </Text>
        </View>
      );
    }

    // If no error, render the child components normally
    return this.props.children;
  }
}

// StyleSheet.create() - Creates optimized style objects for React Native components
// Styles are created once and reused, improving performance compared to inline styles
const styles = StyleSheet.create({
  // errorContainer style - Main container for the error display
  errorContainer: {
    flex: 1,                    // Take up all available space
    justifyContent: 'center',   // Center content vertically
    alignItems: 'center',       // Center content horizontally
    padding: 20,                // 20px padding on all sides
    backgroundColor: '#f5f5f5',  // Light gray background
  },
  // errorTitle style - Styling for the main error title
  errorTitle: {
    fontSize: 24,               // 24pt font size for prominence
    fontWeight: 'bold',         // Bold font weight for emphasis
    color: '#d32f2f',          // Red color to indicate error
    marginBottom: 10,           // 10px margin below the title
  },
  // errorMessage style - Styling for the error message text
  errorMessage: {
    fontSize: 16,               // 16pt font size for readability
    color: '#666',              // Dark gray color for secondary text
    textAlign: 'center',        // Center-align the text
    marginBottom: 10,           // 10px margin below the message
  },
  // errorInstructions style - Styling for the instruction text
  errorInstructions: {
    fontSize: 14,               // 14pt font size for smaller text
    color: '#888',              // Light gray color for tertiary text
    textAlign: 'center',        // Center-align the text
  },
});

// Export the ErrorBoundary component as the default export
// This allows other files to import and use this component
export default ErrorBoundary;

