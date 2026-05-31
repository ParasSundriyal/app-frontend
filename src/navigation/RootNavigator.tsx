import React from 'react';
import { Platform, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { NEO, brutalShadow } from '../theme/neoBrutal';

const neoHeader = {
  backgroundColor: NEO.bg,
  headerTintColor: NEO.ink,
  headerTitleStyle: {
    fontWeight: '900' as const,
    fontSize: 17,
    color: NEO.ink,
  },
  headerShadowVisible: false,
  headerStyle: {
    backgroundColor: NEO.bg,
    borderBottomWidth: NEO.borderWidth,
    borderBottomColor: NEO.ink,
  },
};
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from '../screens/LoadingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProfileStackNavigator } from './ProfileStackNavigator';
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
import MapScreen from '../screens/Maps/MapScreen';
import { MapDownloadScreen } from '../screens/Maps/MapDownloadScreen';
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
          Profile: ['person-circle', 'person-circle-outline'],
          Admin: ['settings', 'settings-outline'],
        };
        const labelMap: Record<string, string> = {
          Dashboard: 'Home',
          Parking: 'Parking',
          Passes: 'Hourly Pass',
          Group: 'Group',
          Chatbot: 'YatraBuddy',
          Profile: 'Profile',
          Admin: 'Admin',
        };

        return {
          headerShown: true,
          ...neoHeader,
          tabBarStyle: {
            backgroundColor: NEO.white,
            borderTopColor: NEO.ink,
            borderTopWidth: NEO.borderWidth,
            paddingTop: Platform.OS === 'ios' ? 10 : 6,
            paddingBottom: Platform.OS === 'ios' ? 0 : 4,
            height: Platform.OS === 'ios' ? 90 : 68,
          },
          tabBarActiveTintColor: NEO.ink,
          tabBarInactiveTintColor: NEO.textHint,
          tabBarLabel: ({ focused, color }) => (
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color }}>
                {labelMap[route.name] || route.name}
              </Text>
              <View
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: 4,
                  marginTop: 2,
                  backgroundColor: focused ? NEO.ink : 'transparent',
                }}
              />
            </View>
          ),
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
        options={{ title: 'Dham connect' }}
      />
      <Tab.Screen
        name="Parking"
        component={ParkingScreen}
        options={{ title: 'Parking', headerShown: false }}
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
        name="Profile"
        component={ProfileStackNavigator}
        options={{ title: 'Profile', headerShown: false }}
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
              options={{ headerShown: true, title: 'Book Hotel', ...neoHeader }}
            />
            <RootStack.Screen
              name="TaxiBooking"
              component={TaxiBookingScreen}
              options={{
                headerShown: true,
                title: 'Book Taxi',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="ItineraryPlanner"
              component={ItineraryPlannerScreen}
              options={{
                headerShown: true,
                title: 'Itinerary planner',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="ItineraryResult"
              component={ItineraryResultScreen}
              options={{
                headerShown: true,
                title: 'Your itinerary',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="LiveDhamDashboard"
              component={LiveDhamDashboardScreen}
              options={{
                headerShown: true,
                title: 'Live Dham',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="OfflineMaps"
              component={MapScreen}
              options={{
                headerShown: true,
                title: 'Offline maps',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="MapDownload"
              component={MapDownloadScreen}
              options={{
                headerShown: true,
                title: 'Download map',
                ...neoHeader,
              }}
            />

            <RootStack.Screen
              name="DhamPass"
              component={DhamPassScreen}
              options={{
                headerShown: true,
                title: 'Dham passes',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="RegistrationWizard"
              component={RegistrationWizardScreen}
              options={{
                headerShown: true,
                title: 'Registration',
                ...neoHeader,
              }}
            />
            <RootStack.Screen
              name="SOS"
              component={SOSScreen}
              options={{
                headerShown: true,
                title: 'SOS',
                ...neoHeader,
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

