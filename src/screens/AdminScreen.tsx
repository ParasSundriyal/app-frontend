import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadows, spacing, typography } from '../theme';

interface AdminStats {
  users: {
    total: number;
    tourists: number;
    groups: number;
  };
  bookings: {
    total: number;
    active: number;
  };
  services: {
    hotels: number;
    taxis: number;
    parkingSlots: number;
    parkingOccupancy: string;
    occupiedParkingSlots: number;
  };
  aiDetection: {
    todayDetections: number;
    activeVehicles: number;
  };
}

interface UserRow {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'user' | 'group' | 'admin';
  isActive: boolean;
  createdAt: string;
}

interface BookingRow {
  _id: string;
  bookingType: 'hotel' | 'taxi' | 'parking';
  status: string;
  amount: number;
  createdAt: string;
  user?: {
    name: string;
    email: string;
  };
}

interface ActivityRow {
  type: string;
  action: string;
  user?: string;
  vehicle?: string;
  location?: string;
  status?: string;
  role?: string;
  timestamp: string;
}

export const AdminScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilters, setUserFilters] = useState({
    role: 'all',
    status: 'all',
    search: '',
  });

  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingFilters, setBookingFilters] = useState({
    type: 'all',
    status: 'all',
  });

  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);

  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const res = await api.admin.getStats();
      if (res.success) {
        setStats(res.stats);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load stats');
    } finally {
      setStatsLoading(false);
    }
  };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await api.admin.getUsers({
        role: userFilters.role === 'all' ? undefined : userFilters.role,
        isActive:
          userFilters.status === 'all'
            ? undefined
            : userFilters.status === 'active',
        search: userFilters.search || undefined,
        page: 1,
        limit: 50,
      });
      if (res.success) {
        setUsers(res.users ?? []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load users');
    } finally {
      setUsersLoading(false);
    }
  };

  const loadBookings = async () => {
    setBookingsLoading(true);
    try {
      const res = await api.admin.getBookings({
        type:
          bookingFilters.type === 'all' ? undefined : bookingFilters.type || undefined,
        status:
          bookingFilters.status === 'all'
            ? undefined
            : bookingFilters.status || undefined,
        page: 1,
        limit: 50,
      });
      if (res.success) {
        setBookings(res.bookings ?? []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load bookings');
    } finally {
      setBookingsLoading(false);
    }
  };

  const loadActivities = async () => {
    setActivitiesLoading(true);
    try {
      const res = await api.admin.getActivities(30);
      if (res.success) {
        setActivities(res.activities ?? []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load activities');
    } finally {
      setActivitiesLoading(false);
    }
  };

  const refreshAll = async () => {
    setError(null);
    await Promise.all([loadStats(), loadUsers(), loadBookings(), loadActivities()]);
  };

  useEffect(() => {
    if (isAdmin) {
      refreshAll();
    } else {
      setStatsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
    }
  }, [userFilters.role, userFilters.status, userFilters.search]);

  useEffect(() => {
    if (isAdmin) {
      loadBookings();
    }
  }, [bookingFilters.type, bookingFilters.status]);

  const toggleUserStatus = async (u: UserRow) => {
    setUpdatingUserId(u._id);
    setError(null);
    try {
      const res = await api.admin.updateUserStatus(u._id, !u.isActive);
      if (res.success) {
        await loadUsers();
        await loadStats();
      } else {
        setError(res.message || 'Failed to update user status.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to update user status.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (!isAdmin) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Admin dashboard</Text>
        <Text style={styles.subtitle}>
          This area is only accessible for admin accounts.
        </Text>
      </View>
    );
  }

  if (statsLoading && !stats) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Admin dashboard</Text>
          <Text style={styles.subtitle}>
            Monitor users, bookings, parking, and AI detections.
          </Text>
        </View>
        <TouchableOpacity style={[styles.button, styles.buttonSecondary]} onPress={refreshAll}>
          <Text style={styles.buttonSecondaryText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {stats && (
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total users</Text>
            <Text style={styles.statValue}>{stats.users.total}</Text>
            <Text style={styles.statMeta}>
              {stats.users.tourists} tourists • {stats.users.groups} groups
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Active bookings</Text>
            <Text style={styles.statValue}>{stats.bookings.active}</Text>
            <Text style={styles.statMeta}>{stats.bookings.total} total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Parking occupancy</Text>
            <Text style={styles.statValue}>
              {stats.services.occupiedParkingSlots}/{stats.services.parkingSlots}
            </Text>
            <Text style={styles.statMeta}>{stats.services.parkingOccupancy}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>AI detections today</Text>
            <Text style={styles.statValue}>
              {stats.aiDetection.todayDetections}
            </Text>
            <Text style={styles.statMeta}>
              {stats.aiDetection.activeVehicles} active vehicles
            </Text>
          </View>
        </View>
      )}

      <View style={styles.adminActions}>
        <TouchableOpacity
          style={styles.adminActionCard}
          onPress={() => navigation.navigate('AdminHourlyPass')}
        >
          <Text style={styles.adminActionTitle}>Hourly Pass Admin</Text>
          <Text style={styles.adminActionSubtitle}>Verify passes, manage slot config</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.adminActionCard}
          onPress={() => navigation.navigate('AdminParking')}
        >
          <Text style={styles.adminActionTitle}>Parking Admin</Text>
          <Text style={styles.adminActionSubtitle}>Manage areas and slots</Text>
        </TouchableOpacity>
      </View>

      {/* Users */}
      <Text style={styles.sectionTitle}>Users</Text>
      <View style={styles.filterRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Search by name or email"
          value={userFilters.search}
          onChangeText={(search) =>
            setUserFilters((f) => ({ ...f, search }))
          }
        />
      </View>
      <View style={styles.filterRow}>
        <View style={{ flexDirection: 'row' }}>
          {['all', 'user', 'group', 'admin'].map((role) => (
            <TouchableOpacity
              key={role}
              style={[
                styles.chip,
                userFilters.role === role && styles.chipSelected,
              ]}
              onPress={() =>
                setUserFilters((f) => ({ ...f, role }))
              }
            >
              <Text
                style={[
                  styles.chipText,
                  userFilters.role === role && styles.chipTextSelected,
                ]}
              >
                {role}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          {['all', 'active', 'inactive'].map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.chip,
                userFilters.status === status && styles.chipSelected,
              ]}
              onPress={() =>
                setUserFilters((f) => ({ ...f, status }))
              }
            >
              <Text
                style={[
                  styles.chipText,
                  userFilters.status === status && styles.chipTextSelected,
                ]}
              >
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {usersLoading ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u._id}
          renderItem={({ item }) => (
            <View style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.name}</Text>
                <Text style={styles.rowMeta}>{item.email}</Text>
                {item.phone ? (
                  <Text style={styles.rowMeta}>{item.phone}</Text>
                ) : null}
                <Text style={styles.rowMeta}>
                  Role: {item.role} • {item.isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.smallButton,
                  item.isActive ? styles.smallButtonDanger : styles.smallButtonPrimary,
                ]}
                onPress={() => toggleUserStatus(item)}
                disabled={updatingUserId === item._id}
              >
                {updatingUserId === item._id ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.smallButtonText}>
                    {item.isActive ? 'Deactivate' : 'Activate'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Bookings */}
      <Text style={styles.sectionTitle}>Bookings</Text>
      <View style={styles.filterRow}>
        <View style={{ flexDirection: 'row' }}>
          {['all', 'hotel', 'taxi', 'parking'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.chip,
                bookingFilters.type === type && styles.chipSelected,
              ]}
              onPress={() =>
                setBookingFilters((f) => ({ ...f, type }))
              }
            >
              <Text
                style={[
                  styles.chipText,
                  bookingFilters.type === type && styles.chipTextSelected,
                ]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          {['all', 'confirmed', 'pending', 'cancelled', 'completed'].map(
            (status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.chip,
                  bookingFilters.status === status && styles.chipSelected,
                ]}
                onPress={() =>
                  setBookingFilters((f) => ({ ...f, status }))
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    bookingFilters.status === status &&
                      styles.chipTextSelected,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ),
          )}
        </View>
      </View>
      {bookingsLoading ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(b) => b._id}
          renderItem={({ item }) => (
            <View style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>
                  {item.bookingType} • ₹{item.amount}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.user?.name ?? 'Unknown'} – {item.user?.email ?? ''}
                </Text>
                <Text style={styles.rowMeta}>
                  Status: {item.status} •{' '}
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      {/* Activities */}
      <Text style={styles.sectionTitle}>Recent activities</Text>
      {activitiesLoading ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item }) => (
            <View style={styles.rowCard}>
              <Text style={styles.rowTitle}>{item.action}</Text>
              <Text style={styles.rowMeta}>
                {item.user ? `User: ${item.user}  ` : ''}
                {item.vehicle ? `Vehicle: ${item.vehicle}  ` : ''}
                {item.location ? `Location: ${item.location}` : ''}
              </Text>
              <Text style={styles.rowMeta}>
                {new Date(item.timestamp).toLocaleString()}
              </Text>
            </View>
          )}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing['2xl'], backgroundColor: colors.background },
  title: { fontSize: typography['2xl'], fontWeight: typography.bold, color: colors.neutral[900] },
  subtitle: { fontSize: typography.sm, color: colors.neutral[500], marginTop: spacing.xs, marginBottom: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  error: { color: colors.error, fontSize: typography.sm, marginTop: spacing.xs },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.lg },
  statCard: { width: '48%', backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, marginRight: '4%', marginBottom: spacing.sm, ...shadows.sm },
  adminActions: { marginTop: spacing.xl, gap: spacing.md },
  adminActionCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadows.sm },
  adminActionTitle: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.neutral[900] },
  adminActionSubtitle: { fontSize: typography.sm, color: colors.neutral[500], marginTop: spacing.xs },
  statLabel: { fontSize: typography.xs, color: colors.neutral[500] },
  statValue: { fontSize: typography.xl, fontWeight: typography.bold, color: colors.neutral[900], marginTop: spacing.xs },
  statMeta: { fontSize: 11, color: colors.neutral[500], marginTop: spacing.xs },
  sectionTitle: { fontSize: typography.lg, fontWeight: typography.semibold, color: colors.neutral[900], marginTop: spacing.xl, marginBottom: spacing.sm },
  filterRow: { marginBottom: spacing.sm },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: typography.sm, backgroundColor: colors.neutral[50] },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.neutral[200], marginRight: spacing.sm, marginBottom: spacing.xs },
  chipSelected: { backgroundColor: colors.primary },
  chipText: { fontSize: typography.xs, color: colors.neutral[800] },
  chipTextSelected: { color: colors.surface },
  rowCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, marginBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', ...shadows.sm },
  rowTitle: { fontSize: typography.base, fontWeight: typography.semibold, color: colors.neutral[900] },
  rowMeta: { fontSize: typography.xs, color: colors.neutral[500] },
  smallButton: { borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginLeft: spacing.sm },
  smallButtonPrimary: { backgroundColor: colors.success },
  smallButtonDanger: { backgroundColor: colors.error },
  smallButtonText: { fontSize: 11, color: colors.surface, fontWeight: typography.semibold },
  button: { borderRadius: radius.lg, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  buttonSecondary: { backgroundColor: colors.neutral[200] },
  buttonSecondaryText: { color: colors.neutral[800], fontSize: typography.sm, fontWeight: typography.medium },
});

