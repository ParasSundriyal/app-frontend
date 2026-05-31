import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen } from '../screens/ProfileScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { NEO } from '../theme/neoBrutal';

export type ProfileStackParamList = {
  ProfileMain: undefined;
  MyBookings: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

const headerOptions = {
  headerStyle: {
    backgroundColor: NEO.bg,
    borderBottomWidth: NEO.borderWidth,
    borderBottomColor: NEO.ink,
  },
  headerTintColor: NEO.ink,
  headerTitleStyle: { fontWeight: '900' as const, fontSize: 17 },
  headerShadowVisible: false,
};

export const ProfileStackNavigator = () => (
  <Stack.Navigator screenOptions={headerOptions}>
    <Stack.Screen
      name="ProfileMain"
      component={ProfileScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="MyBookings"
      component={BookingsScreen}
      options={{ title: 'My Bookings', headerShown: false }}
    />
  </Stack.Navigator>
);
