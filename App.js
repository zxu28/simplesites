// IMPORTS
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TextInput, TouchableOpacity, Modal, Picker } from 'react-native';
import { Calendar } from 'react-native-calendars';
import ICAL from 'ical.js';


// CONSTANTS
const GOOGLE_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby12GiVuGImRqu16g4sOr5h6l-ptx3SqPGhve7H-jhNe8wzIrn8tib3cedPLN3t4F5O/exec";
const CANVAS_ICS_URL = "https://pomfret.instructure.com/feeds/calendars/user_U5a3dGrIE7Y45lSX7KUDM87bRYen3k9NWxyuvQOn.ics";


export default function App() {
  // STATE
  const [manualAssignments, setManualAssignments] = useState({});
  const [googleEvents, setGoogleEvents] = useState({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [currentView, setCurrentView] = useState('calendar');
  const [sortBy, setSortBy] = useState('date');
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    dueDate: '',
    time: '23:59',
    course: '',
    assignmentType: '',
    priority: 'Medium'
  });
  const [isGoogleSignedIn, setIsGoogleSignedIn] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // DROPDOWN OPTIONS
  const courseOptions = [
    { label: 'Select Course', value: '' },
    { label: 'Math', value: 'math' },
    { label: 'English', value: 'english' },
    { label: 'History', value: 'history' },
    { label: 'Science', value: 'science' },
    { label: 'Art', value: 'art' },
    { label: 'Music', value: 'music' },
    { label: 'Physical Education', value: 'pe' },
    { label: 'Other', value: 'other' }
  ];

  const assignmentTypeOptions = [
    { label: 'Select Type', value: '' },
    { label: 'Homework', value: 'Homework' },
    { label: 'Project', value: 'Project' },
    { label: 'Test', value: 'Test' }
  ];

  const priorityOptions = [
    { label: 'High', value: 'High' },
    { label: 'Medium', value: 'Medium' },
    { label: 'Low', value: 'Low' }
  ];

  const priorityColors = {
    High: '#e53935',
    Medium: '#fb8c00',
    Low: '#43a047'
  };



  // PERSISTENCE FUNCTIONS
  const saveManualAssignmentsToStorage = (assignments) => {
    try {
      localStorage.setItem('studyCalendar_manualAssignments', JSON.stringify(assignments));
    } catch (error) {
      console.error('❌ Error saving manual assignments to localStorage:', error);
    }
  };
  
  const saveGoogleEventsToStorage = (events) => {
    try {
      localStorage.setItem('studyCalendar_googleEvents', JSON.stringify(events));
    } catch (error) {
      console.error('❌ Error saving Google events to localStorage:', error);
    }
  };

  // UTILITY FUNCTIONS
  const toLocalTriggerDate = (dueDateYYYYMMDD, daysBefore, hour = 17) => {
    const dueDate = new Date(dueDateYYYYMMDD);
    const triggerDate = new Date(dueDate);
    triggerDate.setDate(triggerDate.getDate() - daysBefore);
    triggerDate.setHours(hour, 0, 0, 0);
    
    const now = new Date();
    if (triggerDate <= now) {
      triggerDate.setTime(now.getTime() + 60000); // 1 minute from now
    }
    
    return triggerDate;
  };


  const categorizeEvent = (title, description = '') => {
    const titleLower = title.toLowerCase();
    const descriptionLower = description.toLowerCase();
    const combinedText = `${titleLower} ${descriptionLower}`;
    
    // Check for assignment-related keywords
    const assignmentKeywords = [
      'homework', 'assignment', 'due', 'deadline', 'submit', 'hand in',
      'test', 'quiz', 'exam', 'midterm', 'final', 'essay', 'paper',
      'project', 'presentation', 'lab report', 'reading', 'chapter',
      'problem set', 'worksheet', 'exercise', 'task', 'read', 'hom'
    ];
    
    const isAssignment = assignmentKeywords.some(keyword => 
      combinedText.includes(keyword)
    );
    
    // Additional check: if the event title is very short and doesn't contain common class words,
    // it might be an assignment (like "A Hom", "pi gi Read", etc.)
    const shortTitleCheck = title.length < 15 && 
      !titleLower.includes('breakfast') && 
      !titleLower.includes('lunch') && 
      !titleLower.includes('chapel') &&
      !titleLower.includes('adv') &&
      !titleLower.includes('ath') &&
      !titleLower.includes('block') &&
      !titleLower.includes('period');
    
    if (isAssignment || shortTitleCheck) {
      return { 
        category: 'Assignment', 
        dotColor: '#e53935',
        isAssignment: true 
      };
    }
    
    // Check for class-related keywords
    if (titleLower.includes('hon') || titleLower.includes('humanities') || 
        titleLower.includes('math') || titleLower.includes('calculus') || 
        titleLower.includes('physics') || titleLower.includes('spanish') ||
        titleLower.includes('class') || titleLower.includes('lecture') ||
        titleLower.includes('section') || titleLower.includes('period')) {
      return { category: 'Classes', dotColor: '#1e88e5' };
    }
    
    // Check for sports/activities
    if (titleLower.includes('cross country') || titleLower.includes('ath') || 
        titleLower.includes('practice') || titleLower.includes('game') ||
        titleLower.includes('match') || titleLower.includes('tournament')) {
      return { category: 'Sports/Activities', dotColor: '#43a047' };
    }
    
    // Check for meetings/chapel/advisory
    if (titleLower.includes('meeting') || titleLower.includes('chapel') || 
        titleLower.includes('advisor') || titleLower.includes('assembly')) {
      return { category: 'Meetings/Chapel/Advisory', dotColor: '#fdd835' };
    }
    
    return { category: 'Other', dotColor: '#9e9e9e' };
  };

  // DATA FETCHING FUNCTIONS
  const fetchGoogleEvents = async () => {
    try {
      const response = await fetch(GOOGLE_APPS_SCRIPT_URL);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      console.log('Raw data from Google Apps Script:', data);
      console.log('Data type:', typeof data);
      console.log('Is array:', Array.isArray(data));
      
      if (!data || !Array.isArray(data)) {
        console.log('No events found or invalid data format');
        return;
      }
      
      const googleEvents = data.map(ev => {
        console.log('Processing event:', ev.title, 'Description:', ev.description);
        const categorization = categorizeEvent(ev.title, ev.description || '');
        console.log('Categorization result:', categorization);
        
        // Create a stable ID based on event properties instead of random
        const eventId = ev.id || `GoogleEvent-${new Date(ev.start).toISOString().split("T")[0]}-${ev.title.replace(/[^a-zA-Z0-9]/g, '').substring(0, 10)}-${new Date(ev.start).getTime()}`;
        
        // Determine event type based on categorization
        const eventType = categorization.isAssignment ? 'GoogleAssignment' : 'GoogleEvent';
        
        console.log('Final event type:', eventType, 'for event:', ev.title);
        
        return {
          title: ev.title,
          date: new Date(ev.start).toISOString().split("T")[0],
          type: eventType,
          category: categorization.category,
          dotColor: categorization.dotColor,
          description: ev.description || '',
          time: new Date(ev.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          endTime: ev.end ? new Date(ev.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          location: ev.location || '',
          id: eventId,
          isAssignment: categorization.isAssignment || false,
          // For assignments, the due date is the event date
          dueDate: categorization.isAssignment ? new Date(ev.start).toISOString().split("T")[0] : null
        };
      });
      
      const categoryBreakdown = googleEvents.reduce((acc, event) => {
        acc[event.category] = (acc[event.category] || 0) + 1;
        return acc;
      }, {});
      
      console.log('Fetched', googleEvents.length, 'Google events');
      console.log('Event IDs:', googleEvents.map(e => e.id).slice(0, 5)); // Log first 5 IDs for debugging
      console.log('Assignment events:', googleEvents.filter(e => e.type === 'GoogleAssignment').map(e => e.title)); // Log assignment titles
      
      setGoogleEvents(prevEvents => {
        const mergedEvents = { ...prevEvents };
        
        googleEvents.forEach(event => {
          const dateKey = event.date;
          
          if (!mergedEvents[dateKey]) {
            mergedEvents[dateKey] = { assignments: [] };
          }
          
          const existingEvents = mergedEvents[dateKey].assignments || [];
          // More robust deduplication: check ID first, then title + time as fallback
          const filteredEvents = existingEvents.filter(existingEvent => {
            if (existingEvent.id === event.id) return false;
            // Fallback: check if same title and time (for events without stable IDs)
            if (existingEvent.title === event.title && 
                existingEvent.time === event.time && 
                existingEvent.type === event.type) {
              return false;
            }
            return true;
          });
          
          mergedEvents[dateKey].assignments = [
            ...filteredEvents,
            event
          ];
        });
        
        return mergedEvents;
      });
      
    } catch (error) {
      console.error('Failed to fetch Google Apps Script events:', error);
      Alert.alert('Error', 'Failed to load Google Calendar events');
    }
  };



  // REACT LIFECYCLE HOOKS
  useEffect(() => {
    fetchGoogleEvents();
    fetchCanvasEvents();
  }, []);

  // GOOGLE CALENDAR FUNCTIONS
  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await fetchGoogleEvents();
      setIsGoogleSignedIn(true);
      Alert.alert('Success', 'Google Calendar events loaded from Apps Script');
    } catch (error) {
      console.error('Google sign-in error:', error);
      Alert.alert('Google Calendar Error', `Failed to load Google Calendar events: ${error.message}`);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      setIsGoogleSignedIn(false);
      setGoogleEvents({});
      
      Alert.alert('Success', 'Disconnected from Google Calendar');
    } catch (error) {
      console.error('Google sign-out error:', error);
      Alert.alert('Error', `Failed to disconnect: ${error.message}`);
    }
  };


  const fetchCanvasEvents = async () => {
    try {
      const response = await fetch(CANVAS_ICS_URL, {
        method: 'GET',
        headers: {
          'Content-Type': 'text/calendar',
        },
      });
      
      if (!response.ok) {
        console.error('Canvas ICS fetch failed:', response.status, response.statusText);
        throw new Error(`Canvas ICS fetch failed: ${response.status} ${response.statusText}`);
      }

      const icsData = await response.text();
      const jcalData = ICAL.parse(icsData);
      const comp = new ICAL.Component(jcalData);
      const vevents = comp.getAllSubcomponents('vevent');
      
      console.log('Fetched', vevents.length, 'Canvas events');
      
      if (vevents.length === 0) {
        console.warn('Canvas ICS returned zero events');
        return;
      }
      
      const canvasEvents = {};
      let canvasAssignmentCount = 0;
      
      vevents.forEach(vevent => {
        try {
          const event = new ICAL.Event(vevent);
          const startDate = event.startDate?.toJSDate();
          const endDate = event.endDate?.toJSDate();
          
          if (!startDate) return;
          
          const dateKey = startDate.toISOString().split('T')[0];
          const eventTitle = event.summary || 'Canvas Assignment';
          const eventDescription = event.description || '';
          const eventLocation = event.location || '';
          
          const canvasAssignment = {
            title: eventTitle,
            description: eventDescription,
            time: startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            endTime: endDate ? endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            type: 'CanvasAssignment',
            category: 'Canvas Assignment',
            dotColor: '#ff9800',
            location: eventLocation,
            id: event.uid || `canvas-${Date.now()}-${Math.random()}`,
            source: 'canvas'
          };
          
          if (!canvasEvents[dateKey]) {
            canvasEvents[dateKey] = { assignments: [] };
          }
          canvasEvents[dateKey].assignments.push(canvasAssignment);
          canvasAssignmentCount++;
          
        } catch (eventError) {
          console.warn('Error parsing Canvas event:', eventError);
        }
      });
      
      setGoogleEvents(prevEvents => {
        const mergedEvents = { ...prevEvents };
        
        Object.keys(canvasEvents).forEach(date => {
          if (!mergedEvents[date]) {
            mergedEvents[date] = { assignments: [] };
          }
          const existingEvents = mergedEvents[date].assignments || [];
          const canvasEventIds = canvasEvents[date].assignments.map(e => e.id);
          const filteredEvents = existingEvents.filter(existingEvent => 
            existingEvent.type !== 'CanvasAssignment' || !canvasEventIds.includes(existingEvent.id)
          );
          mergedEvents[date].assignments = [
            ...filteredEvents,
            ...canvasEvents[date].assignments
          ];
        });
        
        return mergedEvents;
      });

    } catch (error) {
      console.error('Error fetching Canvas events:', error);
      Alert.alert('Canvas Error', `Failed to load Canvas assignments: ${error.message}`);
    }
  };

  // CALENDAR DISPLAY FUNCTIONS
  const getMarkedDates = () => {
    const marked = {};
    let totalAssignments = 0;
    let totalGoogleEvents = 0;

    Object.keys(googleEvents).forEach(date => {
      const dayEvents = googleEvents[date]?.assignments || [];
      
      const allAssignments = dayEvents.filter(event => 
        event.type === 'assignment' || 
        event.type === 'CanvasAssignment' || 
        event.type === 'google' || 
        event.type === 'GoogleEvent' ||
        event.type === 'GoogleAssignment'
      );
      
      if (allAssignments.length === 0) {
        return;
      }
      
      const assignmentCount = dayEvents.filter(event => event.type === 'assignment').length;
      const googleEventCount = dayEvents.filter(event => event.type === 'google').length;
      const googleAppsScriptEventCount = dayEvents.filter(event => event.type === 'GoogleEvent').length;
      const googleAssignmentCount = dayEvents.filter(event => event.type === 'GoogleAssignment').length;
      const canvasAssignmentCount = dayEvents.filter(event => event.type === 'CanvasAssignment').length;
      
      totalAssignments += assignmentCount + googleAssignmentCount;
      totalGoogleEvents += googleEventCount + googleAppsScriptEventCount + canvasAssignmentCount;

      const dots = [];
      const seenTypes = new Set();
      
      allAssignments.forEach(event => {
        let dotColor = event.dotColor;
        
        if (event.type === 'assignment') {
          dotColor = priorityColors[event.priority] || '#ff6b6b';
        } else if (event.type === 'CanvasAssignment') {
          dotColor = '#ff9800';
        } else if (event.type === 'GoogleAssignment') {
          dotColor = '#e53935'; // Red for Google assignments
        } else if (event.type === 'google') {
          dotColor = '#2196f3';
        } else if (event.type === 'GoogleEvent') {
          dotColor = event.dotColor || '#2196f3';
        }
        
        if (!seenTypes.has(dotColor)) {
          dots.push({ 
            key: `${event.type}-${dotColor}`, 
            color: dotColor 
          });
          seenTypes.add(dotColor);
        }
      });
      
      if (dots.length > 0) {
        marked[date] = {
          marked: true,
          dots: dots,
          customStyles: {
            container: {
              backgroundColor: dots[0].color + '20',
              borderRadius: 8,
            },
            text: {
              color: dots[0].color,
              fontWeight: 'bold',
            },
          },
        };
      }
    });

    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: '#2196f3',
        selectedTextColor: '#ffffff',
      };
    }

    return marked;
  };

  const getEventsForSelectedDate = () => {
    const dateEvents = googleEvents[selectedDate]?.assignments || [];
    return dateEvents;
  };

  const toggleAssignmentCompletion = async (assignmentId, dueDate) => {
    console.log('Toggling completion for assignment:', assignmentId);
    
    const assignment = googleEvents[dueDate]?.assignments?.find(a => a.id === assignmentId);
    const isCompleting = !assignment?.completed;
    
    if (isCompleting && assignment?.notificationIds?.length > 0) {
      // Notifications removed for web-only app
    }
    
    setManualAssignments(prevAssignments => ({
      ...prevAssignments,
      [dueDate]: {
        ...prevAssignments[dueDate],
        assignments: prevAssignments[dueDate]?.assignments.map(assignment => 
          assignment.id === assignmentId 
            ? { ...assignment, completed: !assignment.completed }
            : assignment
        ) || []
      }
    }));

    setGoogleEvents(prevEvents => ({
      ...prevEvents,
      [dueDate]: {
        ...prevEvents[dueDate],
        assignments: prevEvents[dueDate]?.assignments.map(assignment => 
          assignment.id === assignmentId 
            ? { ...assignment, completed: !assignment.completed }
            : assignment
        ) || []
      }
    }));

    console.log(`Assignment completion toggled: ${assignment?.title} - ${isCompleting ? 'completed' : 'uncompleted'}`);
  };

  // LIST VIEW FUNCTIONS
  const getAllAssignments = () => {
    const allAssignments = [];
    
    Object.keys(googleEvents).forEach(date => {
      const dayEvents = googleEvents[date]?.assignments || [];
      
      dayEvents.forEach(event => {
        if (event.type === 'assignment' || event.type === 'CanvasAssignment') {
          allAssignments.push({ ...event, dueDate: date });
        }
      });
    });
    
    return allAssignments;
  };

  const getSortedAssignments = () => {
    const assignments = getAllAssignments();
    
    switch (sortBy) {
      case 'class':
        return assignments.sort((a, b) => (a.course || '').localeCompare(b.course || ''));
      case 'type':
        return assignments.sort((a, b) => (a.assignmentType || '').localeCompare(b.assignmentType || ''));
      case 'priority':
        return assignments.sort((a, b) => {
          const priorityOrder = { High: 3, Medium: 2, Low: 1 };
          const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
          if (priorityDiff !== 0) return priorityDiff;
          return new Date(a.dueDate) - new Date(b.dueDate);
        });
      case 'category':
        return assignments.sort((a, b) => {
          const categoryA = a.category || 'Other';
          const categoryB = b.category || 'Other';
          const categoryDiff = categoryA.localeCompare(categoryB);
          if (categoryDiff !== 0) return categoryDiff;
          return new Date(a.dueDate) - new Date(b.dueDate);
        });
      case 'date':
      default:
        return assignments.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    }
  };

  const handleSortChange = (newSortBy) => {
    console.log('Sort changed to:', newSortBy);
    setSortBy(newSortBy);
  };

  const handleDateChange = (event, selectedDate) => {
    const dateValue = event.target.value;
    console.log('Web date picker changed:', dateValue);
    setNewAssignment({...newAssignment, dueDate: dateValue});
  };

  const addNewAssignment = async () => {
    console.log('➕ Add assignment button clicked');
    
    if (!newAssignment.title || !newAssignment.dueDate) {
      console.log('❌ Missing required fields:', { title: !!newAssignment.title, dueDate: !!newAssignment.dueDate });
      Alert.alert('Error', 'Please fill in assignment title and due date');
      return;
    }

    console.log('✅ Adding new assignment:', {
      title: newAssignment.title,
      dueDate: newAssignment.dueDate,
      course: newAssignment.course,
      assignmentType: newAssignment.assignmentType,
      time: newAssignment.time
    });
    
    const dueDate = newAssignment.dueDate;
    const assignment = {
      title: newAssignment.title,
      description: newAssignment.description,
      time: newAssignment.time,
      course: newAssignment.course,
      assignmentType: newAssignment.assignmentType,
      type: 'assignment',
      completed: false,
      priority: newAssignment.priority,
      dotColorByPriority: priorityColors[newAssignment.priority],
      dotColor: priorityColors[newAssignment.priority],
      id: Date.now(),
      notificationIds: []
    };

    const notificationIds = []; // Notifications removed for web-only app
    assignment.notificationIds = notificationIds;

    setManualAssignments(prevAssignments => ({
      ...prevAssignments,
      [dueDate]: {
        ...prevAssignments[dueDate],
        assignments: [
          ...(prevAssignments[dueDate]?.assignments || []),
          assignment
        ]
      }
    }));

    setGoogleEvents(prevEvents => ({
      ...prevEvents,
      [dueDate]: {
        ...prevEvents[dueDate],
        assignments: [
          ...(prevEvents[dueDate]?.assignments || []),
          assignment
        ]
      }
    }));

    console.log('Assignment Added:', {
      title: newAssignment.title,
      type: newAssignment.assignmentType,
      dueDate: newAssignment.dueDate
    });

    setNewAssignment({
      title: '',
      description: '',
      dueDate: '',
      time: '23:59',
      course: '',
      assignmentType: '',
      priority: 'Medium'
    });
    setShowAddModal(false);
    Alert.alert('Success', 'Assignment added successfully!');
  };

  // UI
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Study Calendar</Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.addButton, styles.refreshButton]}
          onPress={() => {
            console.log('🔄 Refresh Calendar & Canvas button clicked');
            fetchGoogleEvents();
            fetchCanvasEvents();
          }}
          
        >
          <Text style={styles.addButtonText}>🔄 Refresh Calendar & Canvas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            console.log('➕ Add Assignment button clicked');
            setShowAddModal(true);
          }}
        >
          <Text style={styles.addButtonText}>+ Add Assignment</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addButton, styles.viewToggleButton]}
          onPress={() => {
            const newView = currentView === 'calendar' ? 'list' : 'calendar';
            console.log('View toggle clicked:', newView);
            setCurrentView(newView);
          }}
        >
          <Text style={styles.addButtonText}>
            {currentView === 'calendar' ? '📋 List View' : '📅 Calendar View'}
          </Text>
        </TouchableOpacity>

        {!isGoogleSignedIn ? (
          <TouchableOpacity
            style={[styles.addButton, styles.googleButton]}
            onPress={handleGoogleSignIn}
            disabled={isGoogleLoading}
          >
            <Text style={styles.addButtonText}>
              {isGoogleLoading ? '⏳ Loading...' : '📅 Connect Google Calendar'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.addButton, styles.googleButton, styles.googleSignedInButton]}
            onPress={handleGoogleSignOut}
          >
            <Text style={styles.addButtonText}>🔒 Disconnect Google Calendar</Text>
          </TouchableOpacity>
        )}
      </View>

      {currentView === 'calendar' ? (
        <>
          <Calendar
            style={styles.calendar}
            current={selectedDate}
            onDayPress={(day) => setSelectedDate(day.dateString)}
            markedDates={getMarkedDates()}
            theme={{
              backgroundColor: '#ffffff',
              calendarBackground: '#ffffff',
              textSectionTitleColor: '#b6c1cd',
              selectedDayBackgroundColor: '#2196f3',
              selectedDayTextColor: '#ffffff',
              todayTextColor: '#2196f3',
              dayTextColor: '#2d4150',
              textDisabledColor: '#d9e1e8',
              dotColor: '#2196f3',
              selectedDotColor: '#ffffff',
              arrowColor: '#2196f3',
              monthTextColor: '#2196f3',
              indicatorColor: '#2196f3',
              textDayFontWeight: '300',
              textMonthFontWeight: 'bold',
              textDayHeaderFontWeight: '300',
              textDayFontSize: 16,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 13,
              textDayFontFamily: 'Comfortaa',
              textMonthFontFamily: 'Comfortaa',
              textDayHeaderFontFamily: 'Comfortaa',
              'stylesheet.calendar.header': {
                header: {
                  backgroundColor: '#ffffff',
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: '#eee',
                },
              },
              'stylesheet.day.basic': {
                base: {
                  height: 44,
                  width: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                today: {
                  backgroundColor: '#e8f3ff',
                  borderRadius: 22,
                },
                selected: {
                  backgroundColor: '#2196f3',
                  borderRadius: 22,
                },
              },
            }}
          />

          <ScrollView style={styles.eventsContainer}>
            <Text style={styles.eventsTitle}>
              Events for {new Date(selectedDate).toLocaleDateString()}
            </Text>

            {getEventsForSelectedDate().length === 0 ? (
              <Text style={styles.noEvents}>No events scheduled for this date</Text>
            ) : (
              getEventsForSelectedDate().map((event, index) => (
                <View
                  key={event.id || index}
                  style={[
                    styles.eventItem,
                    event.type === 'assignment' ? styles.assignmentEvent :
                    event.type === 'study' ? styles.studyEvent :
                    event.type === 'GoogleAssignment' ? styles.googleAssignmentEvent :
                    styles.googleEvent,
                    event.completed && styles.completedEvent
                  ]}
                >
                  {event.type === 'assignment' && (
                    <TouchableOpacity
                      style={styles.checkbox}
                      onPress={() => toggleAssignmentCompletion(event.id, selectedDate)}
                    >
                      <Text style={styles.checkboxText}>
                        {event.completed ? '✅' : '☐'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <View style={styles.eventContent}>
                    <Text style={[
                      styles.eventTitle,
                      event.completed && styles.completedText
                    ]}>
                      {event.title}
                    </Text>
                    <Text style={styles.eventTime}>
                      {event.time}
                      {event.endTime && (event.type === 'google' || event.type === 'GoogleEvent') && ` - ${event.endTime}`}
                      {event.type === 'GoogleAssignment' && ' (Due)'}
                    </Text>
                    {event.description && (
                      <Text style={styles.eventDescription}>{event.description}</Text>
                    )}
                    {event.course && event.type === 'assignment' && (
                      <Text style={styles.eventCourse}>📚 Course: {event.course}</Text>
                    )}
                    {event.assignmentType && event.type === 'assignment' && (
                      <Text style={styles.eventAssignmentType}>📋 Type: {event.assignmentType}</Text>
                    )}
                    {event.priority && event.type === 'assignment' && (
                      <View style={[styles.priorityBadge, { backgroundColor: event.dotColorByPriority }]}>
                        <Text style={styles.priorityBadgeText}>{event.priority}</Text>
                      </View>
                    )}
                    {event.category && (event.type === 'GoogleEvent' || event.type === 'GoogleAssignment') && (
                      <View style={[styles.categoryBadge, { backgroundColor: event.dotColor }]}>
                        <Text style={styles.categoryBadgeText}>{event.category}</Text>
                      </View>
                    )}
                    {event.type === 'CanvasAssignment' && (
                      <View style={[styles.canvasBadge, { backgroundColor: event.dotColor }]}>
                        <Text style={styles.canvasBadgeText}>📘 Canvas</Text>
                      </View>
                    )}
                    {event.location && event.type === 'google' && (
                      <Text style={styles.eventLocation}>📍 {event.location}</Text>
                    )}
                    {event.duration && (
                      <Text style={styles.eventDuration}>Duration: {event.duration}</Text>
                    )}
                    <View style={[
                      styles.eventTypeBadge,
                      event.type === 'assignment' ? styles.assignmentBadge :
                      event.type === 'study' ? styles.studyBadge :
                      styles.googleBadge
                    ]}>
                      <Text style={styles.eventTypeText}>
                        {event.type === 'assignment' ? 'Assignment' :
                         event.type === 'study' ? 'Study Block' :
                         event.type === 'CanvasAssignment' ? 'Canvas Assignment' :
                         event.type === 'GoogleAssignment' ? 'Google Assignment' :
                         event.type === 'GoogleEvent' ? 'Google Event' :
                         'Google Event'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </>
      ) : (
        <ScrollView style={styles.listContainer}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>All Assignments</Text>
            <View style={styles.sortContainer}>
              <Text style={styles.sortLabel}>Sort by:</Text>
              <Picker
                selectedValue={sortBy}
                style={styles.sortPicker}
                onValueChange={handleSortChange}
              >
                <Picker.Item label="Date" value="date" />
                <Picker.Item label="Class" value="class" />
                <Picker.Item label="Type" value="type" />
                <Picker.Item label="Priority" value="priority" />
                <Picker.Item label="Category" value="category" />
              </Picker>
            </View>
          </View>

          {getSortedAssignments().length === 0 ? (
            <Text style={styles.noEvents}>No assignments found</Text>
          ) : (
            getSortedAssignments().map((assignment, index) => (
              <View
                key={assignment.id || index}
                style={[
                  styles.listItem,
                  assignment.completed && styles.completedListItem
                ]}
              >
                <TouchableOpacity
                  style={styles.listCheckbox}
                  onPress={() => toggleAssignmentCompletion(assignment.id, assignment.dueDate)}
                >
                  <Text style={styles.checkboxText}>
                    {assignment.completed ? '✅' : '☐'}
                  </Text>
                </TouchableOpacity>
                <View style={styles.listItemContent}>
                  <Text style={[
                    styles.listItemTitle,
                    assignment.completed && styles.completedText
                  ]}>
                    {assignment.title}
                  </Text>
                  <Text style={styles.listItemDate}>
                    📅 {new Date(assignment.dueDate).toLocaleDateString()}
                  </Text>
                  <Text style={styles.listItemType}>
                    📋 {assignment.assignmentType || 'Assignment'}
                  </Text>
                  <Text style={styles.listItemCourse}>
                    📚 {assignment.course || 'No Course'}
                  </Text>
                  {assignment.priority && (
                    <View style={[styles.priorityBadge, { backgroundColor: assignment.dotColorByPriority }]}>
                      <Text style={styles.priorityBadgeText}>{assignment.priority}</Text>
                    </View>
                  )}
                  {assignment.category && assignment.type === 'GoogleEvent' && (
                    <View style={[styles.categoryBadge, { backgroundColor: assignment.dotColor }]}>
                      <Text style={styles.categoryBadgeText}>{assignment.category}</Text>
                    </View>
                  )}
                  {assignment.type === 'CanvasAssignment' && (
                    <View style={[styles.canvasBadge, { backgroundColor: assignment.dotColor }]}>
                      <Text style={styles.canvasBadgeText}>📘 Canvas</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Add Assignment Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Assignment</Text>

            <TextInput
              style={styles.input}
              placeholder="Assignment Title"
              value={newAssignment.title}
              onChangeText={(text) => setNewAssignment({...newAssignment, title: text})}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (Optional)"
              value={newAssignment.description}
              onChangeText={(text) => setNewAssignment({...newAssignment, description: text})}
            />
            <input
              type="date"
              value={newAssignment.dueDate}
              onChange={handleDateChange}
              style={styles.webDateInput}
            />
            <TextInput
              style={styles.input}
              placeholder="Time (HH:MM, e.g., 23:59)"
              value={newAssignment.time}
              onChangeText={(text) => setNewAssignment({...newAssignment, time: text})}
            />

            {/* Course Dropdown */}
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>Course:</Text>
              <Picker
                selectedValue={newAssignment.course}
                style={styles.picker}
                onValueChange={(itemValue) => setNewAssignment({...newAssignment, course: itemValue})}
              >
                {courseOptions.map((option) => (
                  <Picker.Item key={option.value} label={option.label} value={option.value} />
                ))}
              </Picker>
            </View>

            {/* Assignment Type Dropdown */}
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>Assignment Type:</Text>
              <Picker
                selectedValue={newAssignment.assignmentType}
                style={styles.picker}
                onValueChange={(itemValue) => setNewAssignment({...newAssignment, assignmentType: itemValue})}
              >
                {assignmentTypeOptions.map((option) => (
                  <Picker.Item key={option.value} label={option.label} value={option.value} />
                ))}
              </Picker>
            </View>

            {/* Priority Dropdown */}
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>Priority:</Text>
              <Picker
                selectedValue={newAssignment.priority}
                style={styles.picker}
                onValueChange={(itemValue) => setNewAssignment({...newAssignment, priority: itemValue})}
              >
                {priorityOptions.map((option) => (
                  <Picker.Item key={option.value} label={option.label} value={option.value} />
                ))}
              </Picker>
            </View>

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={addNewAssignment}
              >
                <Text style={styles.modalButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const appFont = 'Comfortaa, sans-serif';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 50,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
    fontFamily: appFont,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingHorizontal: 10,
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
  addButton: {
    backgroundColor: '#007bff',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 150,
  },
  refreshButton: {
    backgroundColor: '#6c757d', // Grey for refresh
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: appFont,
  },
  googleButton: {
    backgroundColor: '#2196f3', // Blue button
  },
  googleSignedInButton: {
    backgroundColor: '#4caf50', // Green when signed in
  },
  viewToggleButton: {
    backgroundColor: '#9c27b0', // Purple for view toggle
  },
  calendar: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 16,
    overflow: 'hidden',
    marginHorizontal: 10,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
  eventsContainer: {
    flex: 1,
    paddingHorizontal: 10,
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
  eventsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
    textAlign: 'center',
    fontFamily: appFont,
  },
  noEvents: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
    fontFamily: appFont,
  },
  eventItem: {
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'column',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  assignmentEvent: {
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b', // Red border
  },
  studyEvent: {
    borderLeftWidth: 4,
    borderLeftColor: '#4caf50', // Green border
  },
  googleEvent: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3', // Blue border
  },
  googleAssignmentEvent: {
    borderLeftWidth: 4,
    borderLeftColor: '#e53935', // Red border for assignments
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
    fontFamily: appFont,
  },
  eventDescription: {
    fontSize: 14,
    color: '#555',
    marginBottom: 5,
    fontFamily: appFont,
  },
  eventTime: {
    fontSize: 14,
    color: '#777',
    marginBottom: 5,
    fontFamily: appFont,
  },
  eventLocation: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic',
    fontFamily: appFont,
  },
  eventCourse: {
    fontSize: 12,
    color: '#4a5568',
    marginBottom: 4,
    fontWeight: '500',
  },
  eventAssignmentType: {
    fontSize: 12,
    color: '#4a5568',
    marginBottom: 8,
    fontWeight: '500',
  },
  eventDuration: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  eventTypeBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 15,
    marginTop: 8,
  },
  assignmentBadge: {
    backgroundColor: '#ffebee', // Light red background
  },
  studyBadge: {
    backgroundColor: '#e8f5e8', // Light green background
  },
  googleBadge: {
    backgroundColor: '#e3f2fd', // Light blue background
  },
  eventTypeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    fontFamily: appFont,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
    fontFamily: appFont,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    minWidth: 100,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#dc3545',
  },
  saveButton: {
    backgroundColor: '#28a745',
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  pickerContainer: {
    marginBottom: 15,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  picker: {
    height: 50,
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 5,
  },
  datePickerText: {
    fontSize: 16,
    color: '#333',
    paddingVertical: 10,
  },
  webDateInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    fontSize: 16,
    width: '100%',
    backgroundColor: '#ffffff',
  },
  // List View Styles
  listContainer: {
    flex: 1,
    paddingHorizontal: 10,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    fontFamily: appFont,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  sortPicker: {
    height: 40,
    width: 120,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 5,
  },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  completedListItem: {
    backgroundColor: '#f8f9fa',
    opacity: 0.7,
  },
  listCheckbox: {
    marginRight: 12,
    marginTop: 2,
  },
  listItemContent: {
    flex: 1,
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
    fontFamily: appFont,
  },
  listItemDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
    fontFamily: appFont,
  },
  listItemType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
    fontFamily: appFont,
  },
  listItemCourse: {
    fontSize: 14,
    color: '#666',
    fontFamily: appFont,
  },
  listItemDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  listItemType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  listItemCourse: {
    fontSize: 14,
    color: '#666',
  },
  // Checkbox and Completion Styles
  checkbox: {
    marginRight: 12,
    marginTop: 2,
  },
  checkboxText: {
    fontSize: 18,
    color: '#333',
  },
  completedEvent: {
    backgroundColor: '#f8f9fa',
    opacity: 0.7,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  eventContent: {
    flex: 1,
  },
  priorityBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  priorityBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  categoryBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  canvasBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  canvasBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});
