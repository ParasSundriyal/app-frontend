import React from 'react';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { colors } from '../theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from '../screens/LoadingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ParkingScreen } from '../screens/ParkingScreen';
import { HourlyPassBookingScreen } from '../screens/HourlyPassBookingScreen';
import { GroupPortalScreen } from '../screens/GroupPortalScreen';
import { HotelBookingScreen } from '../screens/HotelBookingScreen';
import { TaxiBookingScreen } from '../screens/TaxiBookingScreen';
import { AdminScreen } from '../screens/AdminScreen';
import { AdminHourlyPassScreen } from '../screens/AdminHourlyPassScreen';
import { AdminParkingScreen } from '../screens/AdminParkingScreen';
import { ChatbotScreen } from '../screens/ChatbotScreen';
import { ItineraryPlannerScreen } from '../screens/ItineraryPlannerScreen';
import { ItineraryResultScreen } from '../screens/Itinerary/ItineraryResult';
import { LiveDhamDashboardScreen } from '../screens/LiveDhamDashboardScreen';
import { MapScreen } from '../screens/Maps/MapScreen';
import { MapDownloadScreen } from '../screens/Maps/MapDownloadScreen';
import { EasBuildInfoScreen } from '../screens/EasBuildInfoScreen';
import { DhamPassScreen } from '../screens/DhamPassScreen';
import { RegistrationWizardScreen } from '../screens/RegistrationWizardScreen';
import { SOSScreen } from '../screens/SOSScreen';

type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  HotelBooking: undefined;
  TaxiBooking: undefined;
  ItineraryPlanner: { prefill?: Record<string, unknown> } | undefined;
  ItineraryResult: {
    result: Record<string, unknown>;
    itineraryId?: string;
    inputParams?: Record<string, unknown>;
  };
  LiveDhamDashboard: undefined;
  OfflineMaps:
    | {
        initialDham?: string;
        autoSelectRoute?: string;
        focusCoords?: { lat: number; lng: number };
        zoom?: number;
      }
    | undefined;
  MapDownload: undefined;
  EasBuildInfo: undefined;
  DhamPass: undefined;
  RegistrationWizard: undefined;
  SOS: undefined;
};

type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

type AdminStackParamList = {
  AdminMain: undefined;
  AdminHourlyPass: undefined;
  AdminParking: undefined;
};

type MainTabParamList = {
  Dashboard: undefined;
  Parking: undefined;
  Passes: undefined;
  Group: undefined;
  Chatbot: undefined;
  Bookings: undefined;
  Profile: undefined;
  Admin: undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AdminStack = createNativeStackNavigator<AdminStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const AdminStackNavigator = () => (
  <AdminStack.Navigator>
    <AdminStack.Screen
      name="AdminMain"
      component={AdminScreen}
      options={{ title: 'Admin' }}
    />
    <AdminStack.Screen
      name="AdminHourlyPass"
      component={AdminHourlyPassScreen}
      options={{ title: 'Hourly Pass Admin' }}
    />
    <AdminStack.Screen
      name="AdminParking"
      component={AdminParkingScreen}
      options={{ title: 'Parking Admin' }}
    />
  </AdminStack.Navigator>
);

const AuthStackNavigator = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false }}>
    <AuthStack.Screen name="Login" component={LoginScreen} />
    <AuthStack.Screen name="Register" component={RegisterScreen} />
  </AuthStack.Navigator>
);

const MainTabs = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation: _nav }) => {
        // Determine icon names: filled for active, outline for inactive
        const iconMap: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
          Dashboard: ['home', 'home-outline'],
          Parking: ['car', 'car-outline'],
          Passes: ['timer', 'timer-outline'],
          Group: ['people', 'people-outline'],
          Chatbot: ['chatbubble-ellipses', 'chatbubble-ellipses-outline'],
          Bookings: ['calendar', 'calendar-outline'],
          Profile: ['person-circle', 'person-circle-outline'],
          Admin: ['settings', 'settings-outline'],
        };

        return {
          headerShown: true,
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primaryDark,
          headerTitleStyle: { fontWeight: '700' as const, fontSize: 17, color: colors.neutral[900] },
          headerShadowVisible: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            paddingTop: Platform.OS === 'ios' ? 10 : 6,
            paddingBottom: Platform.OS === 'ios' ? 0 : 4,
            height: Platform.OS === 'ios' ? 90 : 68,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.neutral[400],
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' as const, marginTop: 2 },
          tabBarIcon: ({ color, size, focused }) => {
            const [filledIcon, outlineIcon] = iconMap[route.name] ?? ['home', 'home-outline'];
            return <Ionicons name={focused ? filledIcon : outlineIcon} size={focused ? size + 1 : size} color={color} />;
          },
        };
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen
        name="Parking"
        component={ParkingScreen}
        options={{ title: 'Parking' }}
      />
      <Tab.Screen
        name="Passes"
        component={HourlyPassBookingScreen}
        options={{ title: 'Hourly passes' }}
      />
      <Tab.Screen
        name="Group"
        component={GroupPortalScreen}
        options={{ title: 'Group portal' }}
      />
      <Tab.Screen
        name="Chatbot"
        component={ChatbotScreen}
        options={{ title: 'Assistant' }}
      />
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={AdminStackNavigator}
          options={{ title: 'Admin' }}
        />
      )}
      <Tab.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{ title: 'My Bookings' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
};

export const RootNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <RootStack.Screen name="Main" component={MainTabs} />
            <RootStack.Screen
              name="HotelBooking"
              component={HotelBookingScreen}
              options={{
                headerShown: true,
                title: 'Book Hotel',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="TaxiBooking"
              component={TaxiBookingScreen}
              options={{
                headerShown: true,
                title: 'Book Taxi',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="ItineraryPlanner"
              component={ItineraryPlannerScreen}
              options={{
                headerShown: true,
                title: 'Itinerary planner',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="ItineraryResult"
              component={ItineraryResultScreen}
              options={{
                headerShown: true,
                title: 'Your itinerary',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="LiveDhamDashboard"
              component={LiveDhamDashboardScreen}
              options={{
                headerShown: true,
                title: 'Live Dham',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="OfflineMaps"
              component={MapScreen}
              options={{
                headerShown: true,
                title: 'Offline maps',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="MapDownload"
              component={MapDownloadScreen}
              options={{
                headerShown: true,
                title: 'Download map',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="EasBuildInfo"
              component={EasBuildInfoScreen}
              options={{
                headerShown: true,
                title: 'EAS dev build',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="DhamPass"
              component={DhamPassScreen}
              options={{
                headerShown: true,
                title: 'Dham passes',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="RegistrationWizard"
              component={RegistrationWizardScreen}
              options={{
                headerShown: true,
                title: 'Registration',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
            <RootStack.Screen
              name="SOS"
              component={SOSScreen}
              options={{
                headerShown: true,
                title: 'SOS',
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.primaryDark,
                headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
                headerShadowVisible: false,
              }}
            />
          </>
        ) : (
          <RootStack.Screen name="Auth" component={AuthStackNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

