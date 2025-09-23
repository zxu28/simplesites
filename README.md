# Study Calendar - Web App

A React Native Web app that displays Google Calendar events and manual assignments in a unified calendar view. Built with Expo for web deployment.

## Features

### 📅 Calendar View
- Interactive calendar with visual indicators
- Color-coded events (Google Calendar events in blue, manual assignments in red)
- Tap any date to view events for that day
- Comfortaa font for a modern, rounded appearance

### 📚 Event Management
- **Google Calendar Integration**: Fetches events from Google Calendar via Apps Script
- Displays Google Calendar events with full details (title, time, location, description)
- Allows manual addition of custom assignments
- Canvas LMS integration through Google Calendar sync

### 🎨 Clean UI
- Modern, intuitive design with Comfortaa font
- Color-coded event types
- Responsive layout optimized for web browsers
- Clear visual distinction between Google events and manual assignments

## Setup Instructions

### Prerequisites
- Node.js (version 14 or higher)
- Expo CLI (`npm install -g @expo/cli`)
- Google Apps Script setup for Calendar API access

### Installation

1. **Install dependencies:**
   ```bash
   cd StudyCalendar
   npm install
   ```

2. **Set up Google Apps Script:**
   - Create a Google Apps Script project
   - Deploy it as a web app with execute permissions
   - Update the Apps Script URL in App.js

3. **Start the development server:**
   ```bash
   npm start
   ```

4. **Run the app:**
   - The app will automatically open in your web browser
   - Or run `npm run web` for web version specifically

## How It Works

### Google Calendar Integration
- Uses Google Apps Script as a proxy to fetch events
- No OAuth required - works with any Google Calendar
- Fetches events for the next 90 days
- Displays all Google Calendar events with full details

### Manual Assignment Management
- Users can add custom assignments manually
- Assignments are stored locally and displayed alongside Google Calendar events
- Manual assignments appear in red, Google events in blue

### Canvas LMS Integration
- Canvas assignments sync to Google Calendar
- All events (Canvas assignments + Google Calendar events) appear in one place
- No direct Canvas API integration needed

## Project Structure

```
StudyCalendar/
├── App.js                      # Main application component
├── ErrorBoundary.js            # Error handling component
├── index.js                    # App entry point
├── package.json                # Dependencies and scripts
├── app.json                   # Expo configuration (web-only)
├── README.md                  # Documentation
├── LICENSE                    # License file
└── assets/                    # Web assets (favicon only)
```

## Dependencies

- **expo**: Expo framework for React Native Web
- **react-native-calendars**: Calendar component library
- **ical.js**: ICS file parsing
- **react**: React framework
- **react-native-web**: React Native components for web

## Deployment

This app is optimized for web deployment. You can deploy it to:
- Vercel
- Netlify
- GitHub Pages
- Any static hosting service

## License

MIT License - feel free to use this project as a starting point for your own calendar management app!
