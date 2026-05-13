import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../api/client';
import { colors, radius, shadows, spacing, touchOpacity, typography } from '../theme';
import { useAuth } from '../context/AuthContext';

interface GroupMember {
  _id: string;
  name: string;
  email: string;
  phone: string;
  aadhar?: string;
  isVerified?: boolean;
  isActive?: boolean;
}

interface Group {
  _id: string;
  name: string;
  description?: string;
  members: GroupMember[];
}

export const GroupPortalScreen: React.FC = () => {
  const { user } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createVisible, setCreateVisible] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [addMemberVisible, setAddMemberVisible] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [addingMember, setAddingMember] = useState(false);

  const [selectedMember, setSelectedMember] = useState<GroupMember | null>(
    null,
  );

  const [bookingType, setBookingType] = useState<
    'hotel' | 'taxi' | 'parking' | 'hourly' | null
  >(null);

  const [hotels, setHotels] = useState<any[]>([]);
  const [taxis, setTaxis] = useState<any[]>([]);
  const [parkingAreas, setParkingAreas] = useState<any[]>([]);
  const [parkingSlots, setParkingSlots] = useState<any[]>([]);
  const [checkpoints, setCheckpoints] = useState<any[]>([]);
  const [hourlySlots, setHourlySlots] = useState<any[]>([]);

  const [bookingForm, setBookingForm] = useState<any>({});
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const isInstructor = user?.role === 'group';

  const loadGroup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.groups.getMyGroup();
      if (res.success && res.group) {
        setGroup(res.group);
      } else {
        setGroup(null);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load group');
      setGroup(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isInstructor) {
      loadGroup();
    } else {
      setLoading(false);
    }
  }, [isInstructor]);

  const createGroup = async () => {
    if (!groupName.trim()) {
      setError('Group name is required.');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await api.groups.create({
        name: groupName.trim(),
        description: groupDescription.trim() || undefined,
      });
      if (res.success) {
        setCreateVisible(false);
        setGroupName('');
        setGroupDescription('');
        await loadGroup();
      } else {
        setError(res.message || 'Failed to create group.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to create group.');
    } finally {
      setCreating(false);
    }
  };

  const addMember = async () => {
    if (!memberForm.name.trim() || !memberForm.email.trim() || !memberForm.phone.trim()) {
      setError('Member name, email and phone are required.');
      return;
    }
    setAddingMember(true);
    setError(null);
    try {
      const res = await api.groups.addMember({
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        phone: memberForm.phone.trim(),
      });
      if (res.success) {
        setAddMemberVisible(false);
        setMemberForm({ name: '', email: '', phone: '' });
        await loadGroup();
      } else {
        setError(res.message || 'Failed to add member.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to add member.');
    } finally {
      setAddingMember(false);
    }
  };

  const openBookingForMember = async (
    member: GroupMember,
    type: 'hotel' | 'taxi' | 'parking' | 'hourly',
  ) => {
    setSelectedMember(member);
    setBookingType(type);
    setInfo(null);
    setError(null);
    setBookingForm({});

    try {
      if (type === 'hotel') {
        const res = await api.hotels.getAll({ available: true });
        setHotels(res.hotels ?? res.data ?? []);
      } else if (type === 'taxi') {
        const res = await api.taxis.getAll({});
        setTaxis(res.taxis ?? res.data ?? []);
      } else if (type === 'parking') {
        const res = await api.parking.getAreas();
        setParkingAreas(res.areas ?? []);
      } else if (type === 'hourly') {
        const res = await api.checkpoints.getAll();
        setCheckpoints(res.checkpoints ?? []);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load options for booking.');
    }
  };

  const loadParkingSlotsForArea = async (areaId: string) => {
    try {
      const res = await api.parking.getSlots(areaId, { status: 'available' });
      setParkingSlots(res.slots ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load parking slots.');
    }
  };

  const loadHourlySlots = async (checkpointId: string, date: string) => {
    try {
      const res = await api.hourlyPasses.getSlots(checkpointId, date);
      setHourlySlots(res.slots ?? []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load time slots.');
    }
  };

  const submitBookingForMember = async () => {
    if (!selectedMember || !bookingType) return;
    setBookingSubmitting(true);
    setError(null);
    setInfo(null);
    try {
      let res;
      if (bookingType === 'hotel') {
        if (!bookingForm.hotelId || !bookingForm.checkIn || !bookingForm.checkOut) {
          setError('Select hotel and dates.');
          setBookingSubmitting(false);
          return;
        }
        res = await api.hotels.book({
          hotelId: bookingForm.hotelId,
          checkIn: bookingForm.checkIn,
          checkOut: bookingForm.checkOut,
          guests: Number(bookingForm.guests || 1),
          rooms: Number(bookingForm.rooms || 1),
          memberId: selectedMember._id,
        });
      } else if (bookingType === 'taxi') {
        if (
          !bookingForm.taxiId ||
          !bookingForm.pickupLocation ||
          !bookingForm.dropoffLocation ||
          !bookingForm.pickupTime
        ) {
          setError('Fill taxi, locations, and time.');
          setBookingSubmitting(false);
          return;
        }
        res = await api.taxis.book({
          taxiId: bookingForm.taxiId,
          pickupLocation: bookingForm.pickupLocation,
          dropoffLocation: bookingForm.dropoffLocation,
          pickupTime: bookingForm.pickupTime,
          distance: Number(bookingForm.distance || 0),
          memberId: selectedMember._id,
        });
      } else if (bookingType === 'parking') {
        if (!bookingForm.areaId || !bookingForm.slotId || !bookingForm.vehicleNumber) {
          setError('Select area, slot, and vehicle number.');
          setBookingSubmitting(false);
          return;
        }
        res = await api.parking.bookSlot({
          areaId: bookingForm.areaId,
          slotId: bookingForm.slotId,
          vehicleNumber: bookingForm.vehicleNumber.toUpperCase(),
          memberId: selectedMember._id,
        });
      } else if (bookingType === 'hourly') {
        if (
          !bookingForm.checkpointId ||
          !bookingForm.date ||
          !bookingForm.hour ||
          !bookingForm.vehicleOwnerName ||
          !bookingForm.vehicleOwnerPhone ||
          !bookingForm.vehicleNumber
        ) {
          setError('Fill all hourly pass fields.');
          setBookingSubmitting(false);
          return;
        }
        res = await api.hourlyPasses.book({
          checkpointId: bookingForm.checkpointId,
          date: bookingForm.date,
          hour: Number(bookingForm.hour),
          vehicleOwnerName: bookingForm.vehicleOwnerName,
          vehicleOwnerPhone: bookingForm.vehicleOwnerPhone,
          vehicleNumber: bookingForm.vehicleNumber.toUpperCase(),
          numberOfPeople: Number(bookingForm.numberOfPeople || 1),
          memberId: selectedMember._id,
        });
      }

      if (res?.success) {
        setInfo('Booking created successfully for member.');
        setBookingType(null);
        setSelectedMember(null);
      } else if (res) {
        setError(res.message || 'Failed to create booking.');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to create booking.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (!isInstructor) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Group portal</Text>
        <Text style={styles.subtitle}>
          This section is only available for group instructors.
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.title}>Group instructor portal</Text>
        <Text style={styles.subtitle}>
          Manage your group members and book on their behalf.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}

        {!group && (
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary, { marginTop: 16 }]}
            onPress={() => setCreateVisible(true)}
          >
            <Text style={styles.buttonPrimaryText}>Create group</Text>
          </TouchableOpacity>
        )}

        {group && (
          <>
            <View style={styles.groupCard}>
              <Text style={styles.groupName}>{group.name}</Text>
              {group.description ? (
                <Text style={styles.groupDesc}>{group.description}</Text>
              ) : null}
              <Text style={styles.groupMeta}>
                {group.members.length} member
                {group.members.length === 1 ? '' : 's'}
              </Text>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary, { marginTop: 8 }]}
                onPress={() => setAddMemberVisible(true)}
              >
                <Text style={styles.buttonSecondaryText}>Add member</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Members</Text>
            {group.members.length === 0 ? (
              <Text style={styles.emptyText}>
                No members yet. Add your first member to start.
              </Text>
            ) : (
              <FlatList
                data={group.members}
                keyExtractor={(m) => m._id}
                renderItem={({ item }) => (
                  <View style={styles.memberCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.memberName}>{item.name}</Text>
                      <Text style={styles.memberMeta}>{item.email}</Text>
                      <Text style={styles.memberMeta}>{item.phone}</Text>
                    </View>
                    <View style={styles.memberActions}>
                      <TouchableOpacity
                        style={[styles.smallButton, styles.smallButtonOutline]}
                        onPress={() => openBookingForMember(item, 'hotel')}
                      >
                        <Text style={styles.smallButtonText}>Hotel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallButton, styles.smallButtonOutline]}
                        onPress={() => openBookingForMember(item, 'taxi')}
                      >
                        <Text style={styles.smallButtonText}>Taxi</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallButton, styles.smallButtonOutline]}
                        onPress={() => openBookingForMember(item, 'parking')}
                      >
                        <Text style={styles.smallButtonText}>Parking</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallButton, styles.smallButtonOutline]}
                        onPress={() => openBookingForMember(item, 'hourly')}
                      >
                        <Text style={styles.smallButtonText}>Pass</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              />
            )}
          </>
        )}
      </ScrollView>

      {/* Create group modal */}
      <Modal
        visible={createVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create group</Text>
            <TextInput
              style={styles.input}
              placeholder="Group name"
              value={groupName}
              onChangeText={setGroupName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              value={groupDescription}
              onChangeText={setGroupDescription}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary]}
                onPress={() => setCreateVisible(false)}
              >
                <Text style={styles.buttonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary]}
                onPress={createGroup}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonPrimaryText}>Create</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add member modal */}
      <Modal
        visible={addMemberVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddMemberVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add member</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              value={memberForm.name}
              onChangeText={(name) => setMemberForm((m) => ({ ...m, name }))}
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              value={memberForm.email}
              onChangeText={(email) => setMemberForm((m) => ({ ...m, email }))}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone"
              keyboardType="phone-pad"
              value={memberForm.phone}
              onChangeText={(phone) => setMemberForm((m) => ({ ...m, phone }))}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary]}
                onPress={() => setAddMemberVisible(false)}
              >
                <Text style={styles.buttonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary]}
                onPress={addMember}
                disabled={addingMember}
              >
                {addingMember ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonPrimaryText}>Add</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Booking modal for member */}
      <Modal
        visible={!!bookingType && !!selectedMember}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setBookingType(null);
          setSelectedMember(null);
        }}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={{ maxHeight: '80%', width: '100%' }}
            contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 16 }}
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {bookingType === 'hotel'
                  ? `Hotel booking for ${selectedMember?.name}`
                  : bookingType === 'taxi'
                  ? `Taxi booking for ${selectedMember?.name}`
                  : bookingType === 'parking'
                  ? `Parking booking for ${selectedMember?.name}`
                  : `Hourly pass for ${selectedMember?.name}`}
              </Text>

              {bookingType === 'hotel' && (
                <>
                  <Text style={styles.label}>Hotel</Text>
                  <FlatList
                    data={hotels}
                    keyExtractor={(h) => h._id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.chip,
                          bookingForm.hotelId === item._id && styles.chipSelected,
                        ]}
                        onPress={() =>
                          setBookingForm((f: any) => ({
                            ...f,
                            hotelId: item._id,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.chipText,
                            bookingForm.hotelId === item._id &&
                              styles.chipTextSelected,
                          ]}
                        >
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Check-in (YYYY-MM-DD)"
                    value={bookingForm.checkIn || ''}
                    onChangeText={(checkIn) =>
                      setBookingForm((f: any) => ({ ...f, checkIn }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Check-out (YYYY-MM-DD)"
                    value={bookingForm.checkOut || ''}
                    onChangeText={(checkOut) =>
                      setBookingForm((f: any) => ({ ...f, checkOut }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Guests"
                    keyboardType="number-pad"
                    value={String(bookingForm.guests || '1')}
                    onChangeText={(guests) =>
                      setBookingForm((f: any) => ({ ...f, guests }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Rooms"
                    keyboardType="number-pad"
                    value={String(bookingForm.rooms || '1')}
                    onChangeText={(rooms) =>
                      setBookingForm((f: any) => ({ ...f, rooms }))
                    }
                  />
                </>
              )}

              {bookingType === 'taxi' && (
                <>
                  <Text style={styles.label}>Taxi</Text>
                  <FlatList
                    data={taxis.filter((t) => t.isAvailable)}
                    keyExtractor={(t) => t._id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.chip,
                          bookingForm.taxiId === item._id && styles.chipSelected,
                        ]}
                        onPress={() =>
                          setBookingForm((f: any) => ({
                            ...f,
                            taxiId: item._id,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.chipText,
                            bookingForm.taxiId === item._id &&
                              styles.chipTextSelected,
                          ]}
                        >
                          {item.driverName}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Pickup location"
                    value={bookingForm.pickupLocation || ''}
                    onChangeText={(pickupLocation) =>
                      setBookingForm((f: any) => ({ ...f, pickupLocation }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Dropoff location"
                    value={bookingForm.dropoffLocation || ''}
                    onChangeText={(dropoffLocation) =>
                      setBookingForm((f: any) => ({ ...f, dropoffLocation }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Pickup time (ISO string)"
                    value={bookingForm.pickupTime || ''}
                    onChangeText={(pickupTime) =>
                      setBookingForm((f: any) => ({ ...f, pickupTime }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Distance (km)"
                    keyboardType="decimal-pad"
                    value={String(bookingForm.distance || '')}
                    onChangeText={(distance) =>
                      setBookingForm((f: any) => ({ ...f, distance }))
                    }
                  />
                </>
              )}

              {bookingType === 'parking' && (
                <>
                  <Text style={styles.label}>Area</Text>
                  <FlatList
                    data={parkingAreas}
                    keyExtractor={(a) => a._id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.chip,
                          bookingForm.areaId === item._id && styles.chipSelected,
                        ]}
                        onPress={() => {
                          setBookingForm((f: any) => ({
                            ...f,
                            areaId: item._id,
                            slotId: '',
                          }));
                          loadParkingSlotsForArea(item._id);
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            bookingForm.areaId === item._id &&
                              styles.chipTextSelected,
                          ]}
                        >
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                  {bookingForm.areaId ? (
                    <>
                      <Text style={styles.label}>Slot</Text>
                      <FlatList
                        data={parkingSlots}
                        keyExtractor={(s) => s.id || s._id}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        renderItem={({ item }) => (
                          <TouchableOpacity
                            style={[
                              styles.chip,
                              bookingForm.slotId === (item.id || item._id) &&
                                styles.chipSelected,
                            ]}
                            onPress={() =>
                              setBookingForm((f: any) => ({
                                ...f,
                                slotId: item.id || item._id,
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.chipText,
                                bookingForm.slotId === (item.id || item._id) &&
                                  styles.chipTextSelected,
                              ]}
                            >
                              {item.slotNumber}
                            </Text>
                          </TouchableOpacity>
                        )}
                      />
                    </>
                  ) : null}
                  <TextInput
                    style={styles.input}
                    placeholder="Vehicle number"
                    value={bookingForm.vehicleNumber || ''}
                    onChangeText={(vehicleNumber) =>
                      setBookingForm((f: any) => ({ ...f, vehicleNumber }))
                    }
                  />
                </>
              )}

              {bookingType === 'hourly' && (
                <>
                  <Text style={styles.label}>Checkpoint</Text>
                  <FlatList
                    data={checkpoints}
                    keyExtractor={(c) => c._id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.chip,
                          bookingForm.checkpointId === item._id &&
                            styles.chipSelected,
                        ]}
                        onPress={() => {
                          setBookingForm((f: any) => ({
                            ...f,
                            checkpointId: item._id,
                            hour: '',
                          }));
                          if (bookingForm.date) {
                            loadHourlySlots(item._id, bookingForm.date);
                          }
                        }}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            bookingForm.checkpointId === item._id &&
                              styles.chipTextSelected,
                          ]}
                        >
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Date (YYYY-MM-DD)"
                    value={bookingForm.date || ''}
                    onChangeText={(date) => {
                      setBookingForm((f: any) => ({ ...f, date, hour: '' }));
                      if (bookingForm.checkpointId && date) {
                        loadHourlySlots(bookingForm.checkpointId, date);
                      }
                    }}
                  />
                  {bookingForm.checkpointId && bookingForm.date ? (
                    <>
                      <Text style={styles.label}>Time slot</Text>
                      <FlatList
                        data={hourlySlots.filter(
                          (s) => s.isActive && s.available > 0 && !s.isPast,
                        )}
                        keyExtractor={(s) => String(s.hour)}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        renderItem={({ item }) => (
                          <TouchableOpacity
                            style={[
                              styles.chip,
                              bookingForm.hour === item.hour && styles.chipSelected,
                            ]}
                            onPress={() =>
                              setBookingForm((f: any) => ({
                                ...f,
                                hour: item.hour,
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.chipText,
                                bookingForm.hour === item.hour &&
                                  styles.chipTextSelected,
                              ]}
                            >
                              {item.start}-{item.end}
                            </Text>
                          </TouchableOpacity>
                        )}
                      />
                    </>
                  ) : null}
                  <TextInput
                    style={styles.input}
                    placeholder="Owner name"
                    value={bookingForm.vehicleOwnerName || ''}
                    onChangeText={(vehicleOwnerName) =>
                      setBookingForm((f: any) => ({ ...f, vehicleOwnerName }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Owner phone"
                    keyboardType="phone-pad"
                    value={bookingForm.vehicleOwnerPhone || ''}
                    onChangeText={(vehicleOwnerPhone) =>
                      setBookingForm((f: any) => ({ ...f, vehicleOwnerPhone }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Vehicle number"
                    value={bookingForm.vehicleNumber || ''}
                    onChangeText={(vehicleNumber) =>
                      setBookingForm((f: any) => ({ ...f, vehicleNumber }))
                    }
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Number of people"
                    keyboardType="number-pad"
                    value={String(bookingForm.numberOfPeople || '1')}
                    onChangeText={(numberOfPeople) =>
                      setBookingForm((f: any) => ({ ...f, numberOfPeople }))
                    }
                  />
                </>
              )}

              {error ? <Text style={styles.error}>{error}</Text> : null}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.buttonSecondary]}
                  onPress={() => {
                    setBookingType(null);
                    setSelectedMember(null);
                  }}
                >
                  <Text style={styles.buttonSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.buttonPrimary]}
                  onPress={submitBookingForMember}
                  disabled={bookingSubmitting}
                >
                  {bookingSubmitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonPrimaryText}>Book</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#F5F7FB',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F3A5F',
  },
  subtitle: {
    fontSize: 13,
    color: '#5F6C7B',
    marginTop: 4,
    marginBottom: 12,
  },
  error: {
    color: '#B91C1C',
    fontSize: 13,
    marginTop: 4,
  },
  info: {
    color: '#166534',
    fontSize: 13,
    marginTop: 4,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginTop: 16,
  },
  groupName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
  },
  groupDesc: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  groupMeta: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F3A5F',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#6B7280',
    marginVertical: 8,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  memberMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  memberActions: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  smallButton: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 4,
  },
  smallButtonOutline: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  smallButtonText: {
    fontSize: 11,
    color: '#111827',
  },
  button: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  buttonSecondary: {
    backgroundColor: '#E5E7EB',
  },
  buttonSecondaryText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '500',
  },
  buttonPrimary: {
    backgroundColor: '#1D4ED8',
  },
  buttonPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    marginRight: 8,
    marginTop: 4,
  },
  chipSelected: {
    backgroundColor: '#1D4ED8',
  },
  chipText: {
    fontSize: 12,
    color: '#111827',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
});

