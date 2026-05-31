import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Actions, Bubble, Composer, GiftedChat, IMessage, InputToolbar, Send } from 'react-native-gifted-chat';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { buildOfflineReply } from '../chatbot/utils/reply';
import { DhamSarthiResponse } from '../chatbot/types/dhamSarthi';
import { DhamSarthiCard } from '../components/DhamSarthiCard';
import { resolveActionQuery } from '../chatbot/utils/dhamContext';
import { TOKENS } from '../theme/tokens';

const BOT_ID = 2;
const QUICK_PROMPTS = [
  { label: '🛕 Yamunotri', text: 'Tell me about Yamunotri' },
  { label: '🛕 Gangotri', text: 'Tell me about Gangotri' },
  { label: '🛕 Kedarnath', text: 'Tell me about Kedarnath' },
  { label: '🛕 Badrinath', text: 'Tell me about Badrinath' },
];

type BotMessage = IMessage & { dhamSarthi?: DhamSarthiResponse };

function buildBotMessage(text: string, structured?: DhamSarthiResponse): BotMessage {
  return {
    _id: Math.random().toString(36).slice(2),
    text: structured?.summary || text,
    createdAt: new Date(),
    user: { _id: BOT_ID, name: 'DhamSarthi' },
    dhamSarthi: structured,
  };
}

export const ChatbotScreen: React.FC = () => {
  const { user } = useAuth();
  const [typing, setTyping] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [messages, setMessages] = useState<BotMessage[]>([
    buildBotMessage(
      'Namaste, pilgrim! 🙏 I am DhamSarthi AI. Ask me about routes, darshan timings, hotels, crowd, weather, or emergency help.',
    ),
  ]);

  const currentUser = useMemo(
    () => ({
      _id: user?.id || 1,
      name: user?.name || 'You',
    }),
    [user?.id, user?.name],
  );

  const getHybridReply = useCallback(
    async (messageText: string): Promise<{ reply: string; structured?: DhamSarthiResponse }> => {
      try {
        const response = await api.chatbot.ask(messageText, user?.id);
        setOfflineMode(false);
        return {
          reply: response.reply,
          structured: response.structured,
        };
      } catch {
        const local = buildOfflineReply(messageText, user?.id);
        setOfflineMode(true);
        return {
          reply: local.reply,
          structured: local.structured,
        };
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
      const { reply, structured } = await getHybridReply(userMessage.text.trim());
      setTyping(false);

      setMessages((previous) => GiftedChat.append(previous, [buildBotMessage(reply, structured)]));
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
          <Ionicons name="send" size={17} color={TOKENS.colors.white} />
        </View>
      </Send>
    );
  }, []);

  const handleActionPress = useCallback(
    (action: string, cardData?: Record<string, unknown>, cardTitle?: string) => {
      const query = resolveActionQuery(action, messages, cardData, cardTitle, BOT_ID);
      sendQuickPrompt(query);
    },
    [messages, sendQuickPrompt],
  );

  const renderBubble = useCallback(
    (props: any) => {
      const botMsg = props.currentMessage as BotMessage;
      const isBot = botMsg?.user?._id === BOT_ID;

      if (isBot && botMsg.dhamSarthi) {
        return (
          <View style={styles.botCardWrap}>
            <DhamSarthiCard
              response={botMsg.dhamSarthi}
              onActionPress={(action) =>
                handleActionPress(action, botMsg.dhamSarthi?.data, botMsg.dhamSarthi?.title)
              }
            />
          </View>
        );
      }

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
    },
    [handleActionPress],
  );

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
        placeholderTextColor={TOKENS.colors.textHint}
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
            <Ionicons name="mic" size={17} color={TOKENS.colors.textSub} />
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
            <Text style={styles.botName}>DhamSarthi AI</Text>
            <View style={styles.botStatusRow}>
              <View style={[styles.statusDot, offlineMode ? styles.statusDotOffline : styles.statusDotOnline]} />
              <Text style={styles.botStatusText}>{offlineMode ? 'Offline mode' : 'Online'}</Text>
            </View>
          </View>
          {typing && <ActivityIndicator size="small" color={TOKENS.colors.teal} style={styles.typingIndicator} />}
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
  container: { flex: 1, backgroundColor: TOKENS.colors.bgSecondary },

  // Bot Header
  botHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.lg,
    paddingVertical: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.card,
    borderBottomWidth: 0.5,
    borderBottomColor: TOKENS.colors.borderMid,
    gap: TOKENS.spacing.md,
  },
  botAvatar: {
    width: 36,
    height: 36,
    borderRadius: TOKENS.radius.full,
    backgroundColor: TOKENS.colors.forest,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
  },
  botAvatarText: { fontSize: 18 },
  botInfo: { flex: 1 },
  botName: { fontSize: 16, fontWeight: '600', color: TOKENS.colors.text },
  botStatusRow: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.xs, marginTop: TOKENS.spacing.xs },
  statusDot: { width: 7, height: 7, borderRadius: TOKENS.radius.full },
  statusDotOnline: { backgroundColor: TOKENS.colors.success },
  statusDotOffline: { backgroundColor: TOKENS.colors.amber },
  botStatusText: { fontSize: TOKENS.font.xs, color: TOKENS.colors.teal, fontWeight: '500' },
  typingIndicator: { marginLeft: TOKENS.spacing.sm },

  // Quick Prompts
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: TOKENS.spacing.lg,
    marginVertical: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
    flexWrap: 'wrap',
  },
  quickChip: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.full,
    paddingVertical: TOKENS.spacing.sm,
    paddingHorizontal: 14,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.borderMid,
  },
  quickText: {
    color: TOKENS.colors.textSub,
    fontSize: TOKENS.font.sm,
    fontWeight: '500',
  },

  botCardWrap: { marginLeft: 8, marginRight: 48, marginVertical: 4 },

  // Chat Bubbles
  sendButton: {
    marginRight: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
    backgroundColor: TOKENS.colors.forest,
    width: 40,
    height: 40,
    borderRadius: TOKENS.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: { marginLeft: TOKENS.spacing.xs, marginBottom: TOKENS.spacing.sm },
  micButton: {
    width: 36,
    height: 36,
    borderRadius: TOKENS.radius.full,
    borderWidth: 0,
    backgroundColor: TOKENS.colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLeft: {
    backgroundColor: TOKENS.colors.tealLight,
    borderWidth: 0,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  bubbleRight: {
    backgroundColor: TOKENS.colors.forest,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  bubbleTextLeft: { color: TOKENS.colors.forest, fontSize: 14, lineHeight: 20 },
  bubbleTextRight: { color: TOKENS.colors.white, fontSize: 14, lineHeight: 20 },

  // Input toolbar
  inputToolbar: {
    borderTopWidth: 0.5,
    borderTopColor: TOKENS.colors.borderMid,
    backgroundColor: TOKENS.colors.card,
    paddingTop: TOKENS.spacing.sm,
    paddingBottom: TOKENS.spacing.md,
    paddingHorizontal: TOKENS.spacing.md,
  },
  composer: {
    backgroundColor: TOKENS.colors.bgSecondary,
    borderWidth: 0,
    borderRadius: 20,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: 10,
    paddingBottom: 10,
    marginLeft: TOKENS.spacing.sm,
    marginRight: TOKENS.spacing.xs,
    color: TOKENS.colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
