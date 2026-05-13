import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Actions, Bubble, Composer, GiftedChat, IMessage, InputToolbar, Send } from 'react-native-gifted-chat';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { buildOfflineReply } from '../chatbot/utils/reply';
import { colors, radius, spacing, typography } from '../theme';

const BOT_ID = 2;
const QUICK_PROMPTS = [
  { label: '🗺️ Kedarnath route', text: 'Kedarnath route' },
  { label: '🌤️ Best time', text: 'Best time' },
  { label: '🌧️ Weather', text: 'Weather' },
];

function buildBotMessage(text: string): IMessage {
  return {
    _id: Math.random().toString(36).slice(2),
    text,
    createdAt: new Date(),
    user: { _id: BOT_ID, name: 'Yatra Bot' },
  };
}

export const ChatbotScreen: React.FC = () => {
  const { user } = useAuth();
  const [typing, setTyping] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [messages, setMessages] = useState<IMessage[]>([
    buildBotMessage('Namaste! 🙏 Ask me anything about Char Dham Yatra in Hindi, English, or Hinglish.'),
  ]);

  const currentUser = useMemo(
    () => ({
      _id: user?.id || 1,
      name: user?.name || 'You',
    }),
    [user?.id, user?.name],
  );

  const getHybridReply = useCallback(
    async (messageText: string): Promise<string> => {
      try {
        const response = await api.chatbot.ask(messageText, user?.id);
        setOfflineMode(false);
        return response.reply;
      } catch {
        const local = buildOfflineReply(messageText, user?.id);
        setOfflineMode(true);
        return local.reply;
      }
    },
    [user?.id],
  );

  const onSend = useCallback(
    async (newMessages: IMessage[] = []) => {
      setMessages((previous) => GiftedChat.append(previous, newMessages));
      const userMessage = newMessages[0];
      if (!userMessage?.text?.trim()) return;

      setTyping(true);
      const reply = await getHybridReply(userMessage.text.trim());
      setTyping(false);

      setMessages((previous) => GiftedChat.append(previous, [buildBotMessage(reply)]));
    },
    [getHybridReply],
  );

  const sendQuickPrompt = useCallback(
    (text: string) => {
      void onSend([
        {
          _id: Math.random().toString(36).slice(2),
          text,
          createdAt: new Date(),
          user: currentUser,
        },
      ]);
    },
    [currentUser, onSend],
  );

  const renderSend = useCallback((props: any) => {
    return (
      <Send {...props}>
        <View style={styles.sendButton}>
          <Ionicons name="send" size={17} color={colors.surface} />
        </View>
      </Send>
    );
  }, []);

  const renderBubble = useCallback((props: any) => {
    return (
      <Bubble
        {...props}
        wrapperStyle={{
          left: [styles.bubbleLeft, props.wrapperStyle?.left],
          right: [styles.bubbleRight, props.wrapperStyle?.right],
        }}
        textStyle={{
          left: [styles.bubbleTextLeft, props.textStyle?.left],
          right: [styles.bubbleTextRight, props.textStyle?.right],
        }}
      />
    );
  }, []);

  const renderInputToolbar = useCallback((props: any) => {
    return (
      <InputToolbar
        {...props}
        containerStyle={styles.inputToolbar}
        primaryStyle={{ alignItems: 'center' }}
      />
    );
  }, []);

  const renderComposer = useCallback((props: any) => {
    return (
      <Composer
        {...props}
        textInputStyle={styles.composer}
        placeholder="Ask about Char Dham Yatra…"
        placeholderTextColor={colors.neutral[400]}
      />
    );
  }, []);

  const onVoiceInput = useCallback(() => {
    Alert.alert(
      'Voice Input',
      'Microphone input option is added. To enable live speech-to-text, we need a speech recognition package/config based on your build type (Expo Go vs dev build).',
    );
  }, []);

  const renderActions = useCallback((props: any) => {
    return (
      <Actions
        {...props}
        containerStyle={styles.actionsContainer}
        icon={() => (
          <View style={styles.micButton}>
            <Ionicons name="mic" size={17} color={colors.primary} />
          </View>
        )}
        onPressActionButton={onVoiceInput}
      />
    );
  }, [onVoiceInput]);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        {/* Bot Header */}
        <View style={styles.botHeader}>
          <View style={styles.botAvatar}>
            <Text style={styles.botAvatarText}>🤖</Text>
          </View>
          <View style={styles.botInfo}>
            <Text style={styles.botName}>Yatra Bot</Text>
            <View style={styles.botStatusRow}>
              <View style={[styles.statusDot, offlineMode ? styles.statusDotOffline : styles.statusDotOnline]} />
              <Text style={styles.botStatusText}>{offlineMode ? 'Offline mode' : 'Online'}</Text>
            </View>
          </View>
          {typing && <ActivityIndicator size="small" color={colors.primary} style={styles.typingIndicator} />}
        </View>

        {/* Quick Prompts */}
        <View style={styles.quickRow}>
          {QUICK_PROMPTS.map((prompt) => (
            <TouchableOpacity
              key={prompt.text}
              style={styles.quickChip}
              onPress={() => sendQuickPrompt(prompt.text)}
              activeOpacity={0.75}
            >
              <Text style={styles.quickText}>{prompt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <GiftedChat
          messages={messages}
          onSend={onSend}
          user={currentUser}
          renderSend={renderSend}
          renderActions={renderActions}
          renderBubble={renderBubble}
          renderInputToolbar={renderInputToolbar}
          renderComposer={renderComposer}
          bottomOffset={Platform.OS === 'ios' ? 12 : 0}
          textInputProps={{ autoCorrect: true }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Bot Header
  botHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  botAvatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary + '40',
  },
  botAvatarText: { fontSize: 22 },
  botInfo: { flex: 1 },
  botName: { fontSize: typography.base, fontWeight: typography.bold, color: colors.neutral[900] },
  botStatusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  statusDot: { width: 7, height: 7, borderRadius: radius.full },
  statusDotOnline: { backgroundColor: colors.success },
  statusDotOffline: { backgroundColor: colors.warning },
  botStatusText: { fontSize: typography.xs, color: colors.neutral[500], fontWeight: typography.medium },
  typingIndicator: { marginLeft: spacing.sm },

  // Quick Prompts
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  quickChip: {
    backgroundColor: colors.primarySubtle,
    borderRadius: radius.full,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  quickText: {
    color: colors.primary,
    fontSize: typography.xs,
    fontWeight: typography.semibold,
  },

  // Chat Bubbles
  sendButton: {
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.primary,
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: { marginLeft: spacing.xs, marginBottom: spacing.sm },
  micButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.primary + '40',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLeft: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderBottomLeftRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  bubbleRight: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    borderBottomRightRadius: radius.sm,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  bubbleTextLeft: { color: colors.neutral[900], fontSize: typography.base, lineHeight: 22 },
  bubbleTextRight: { color: colors.surface, fontSize: typography.base, lineHeight: 22 },

  // Input toolbar
  inputToolbar: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  composer: {
    backgroundColor: colors.neutral[50],
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    marginLeft: spacing.sm,
    marginRight: spacing.xs,
    color: colors.neutral[900],
    fontSize: typography.base,
    lineHeight: 22,
  },
});
