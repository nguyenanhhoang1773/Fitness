import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  TextInput, FlatList, KeyboardAvoidingView, Platform,
  Animated, SafeAreaView, StatusBar,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { API_URL } from '../../lib/api'

// ─── Types ────────────────────────────────────────────────────────────────────

type Message = {
  id:      string
  role:    'user' | 'assistant'
  content: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const WELCOME: Message = {
  id:      'welcome',
  role:    'assistant',
  content: 'Xin chào! 👋 Tôi là AI Assistant của FitnessApp.\nTôi có thể giúp bạn về lịch tập, dinh dưỡng, hoặc cách sử dụng app.\nBạn muốn hỏi gì?',
}

const SUGGESTIONS = [
  'Kế hoạch AI hoạt động như thế nào?',
  'Tôi nên ăn gì trước khi tập?',
  'Cách tính calo mục tiêu?',
  'Mẹo tập luyện cho người mới?',
]

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current]

  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(dot, { toValue: -7, duration: 280, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0,  duration: 280, useNativeDriver: true }),
          Animated.delay(480),
        ]),
      ),
    )
    anims.forEach(a => a.start())
    return () => anims.forEach(a => a.stop())
  }, [])

  return (
    <View style={td.row}>
      {dots.map((dot, i) => (
        <Animated.View key={i} style={[td.dot, { transform: [{ translateY: dot }] }]} />
      ))}
    </View>
  )
}

const td = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 2 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#C4B5F4' },
})

// ─── Main component ───────────────────────────────────────────────────────────

export default function ChatBubble() {
  const [open,     setOpen]     = useState(false)
  const [messages, setMessages] = useState<Message[]>([WELCOME])
  const [input,    setInput]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const flatRef  = useRef<FlatList>(null)
  const inputRef = useRef<TextInput>(null)

  // Pulse animation on the floating button
  const pulse = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1,  duration: 1200, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1.0,  duration: 1200, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [])

  const scrollToEnd = useCallback(() => {
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 80)
  }, [])

  const sendMessage = useCallback(async (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || loading) return

    setInput('')
    const userMsg: Message = { id: `u${Date.now()}`, role: 'user', content: msg }

    setMessages(prev => {
      const next = [...prev, userMsg]
      setTimeout(() => scrollToEnd(), 50)
      return next
    })
    setLoading(true)

    try {
      const historyForApi = [...messages, userMsg]
        .filter(m => m.id !== 'welcome')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }))

      const res  = await fetch(`${API_URL}/api/chatbot`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message: msg, history: historyForApi.slice(0, -1) }),
      })
      const data = await res.json()

      const aiMsg: Message = {
        id:      `a${Date.now()}`,
        role:    'assistant',
        content: data.reply ?? 'Xin lỗi, có lỗi xảy ra.',
      }
      setMessages(prev => {
        const next = [...prev, aiMsg]
        setTimeout(() => scrollToEnd(), 50)
        return next
      })
    } catch {
      setMessages(prev => [...prev, {
        id:      `e${Date.now()}`,
        role:    'assistant',
        content: 'Xin lỗi, không thể kết nối server. Vui lòng thử lại.',
      }])
    } finally {
      setLoading(false)
    }
  }, [input, loading, messages, scrollToEnd])

  const isFirstMessage = messages.length === 1

  return (
    <>
      {/* ── Floating bubble ──────────────────────────────────────────────── */}
      <Animated.View style={[s.floatWrap, { transform: [{ scale: pulse }] }]}>
        <TouchableOpacity style={s.floatBtn} onPress={() => setOpen(true)} activeOpacity={0.85}>
          <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      {/* ── Chat modal ───────────────────────────────────────────────────── */}
      <Modal visible={open} animationType="slide" statusBarTranslucent>
        <StatusBar barStyle="dark-content" />
        <SafeAreaView style={s.modal}>

          {/* Header */}
          <View style={s.header}>
            <TouchableOpacity style={s.headerBtn} onPress={() => setOpen(false)}>
              <Ionicons name="chevron-down-outline" size={22} color={colors.dark} />
            </TouchableOpacity>
            <View style={s.headerCenter}>
              <View style={s.headerAvatar}>
                <Ionicons name="sparkles" size={17} color={colors.primary} />
              </View>
              <View>
                <Text style={s.headerTitle}>AI Assistant</Text>
                <Text style={s.headerSub}>Powered by OpenAI</Text>
              </View>
            </View>
            <TouchableOpacity
              style={s.headerBtn}
              onPress={() => setMessages([WELCOME])}
            >
              <Ionicons name="trash-outline" size={19} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            {/* Messages list */}
            <FlatList
              ref={flatRef}
              data={messages}
              keyExtractor={m => m.id}
              contentContainerStyle={s.listContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={scrollToEnd}
              renderItem={({ item }) => (
                <View style={[s.msgRow, item.role === 'user' && s.msgRowUser]}>
                  {item.role === 'assistant' && (
                    <View style={s.aiAvatar}>
                      <Ionicons name="sparkles" size={13} color={colors.primary} />
                    </View>
                  )}
                  <View style={[s.bubble, item.role === 'user' ? s.userBubble : s.aiBubble]}>
                    <Text style={[s.bubbleText, item.role === 'user' && s.userBubbleText]}>
                      {item.content}
                    </Text>
                  </View>
                </View>
              )}
              ListFooterComponent={loading ? (
                <View style={s.msgRow}>
                  <View style={s.aiAvatar}>
                    <Ionicons name="sparkles" size={13} color={colors.primary} />
                  </View>
                  <View style={s.aiBubble}>
                    <TypingDots />
                  </View>
                </View>
              ) : null}
            />

            {/* Suggestion chips (only on welcome state) */}
            {isFirstMessage && !loading && (
              <View style={s.suggestWrap}>
                {SUGGESTIONS.map((q, i) => (
                  <TouchableOpacity key={i} style={s.suggestChip} onPress={() => sendMessage(q)} activeOpacity={0.78}>
                    <Text style={s.suggestText}>{q}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Input bar */}
            <View style={s.inputRow}>
              <TextInput
                ref={inputRef}
                style={s.input}
                value={input}
                onChangeText={setInput}
                placeholder="Nhắn tin với AI..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={500}
                returnKeyType="send"
                onSubmitEditing={() => sendMessage()}
                blurOnSubmit={false}
              />
              <TouchableOpacity
                style={[s.sendBtn, (!input.trim() || loading) && s.sendBtnDisabled]}
                onPress={() => sendMessage()}
                disabled={!input.trim() || loading}
                activeOpacity={0.85}
              >
                <Ionicons name="send" size={17} color="#fff" />
              </TouchableOpacity>
            </View>

          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  // Floating button
  floatWrap: {
    position:  'absolute',
    bottom:    90,
    right:     20,
    zIndex:    999,
    shadowColor:   colors.primary,
    shadowOffset:  { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius:  14,
    elevation:     10,
  },
  floatBtn: {
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },

  // Modal
  modal: { flex: 1, backgroundColor: colors.bg },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  headerBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center',
  },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.iconPurple,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '800', color: colors.dark },
  headerSub:   { fontSize: 11, color: colors.textMuted, fontWeight: '500' },

  // Messages
  listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, gap: 10 },

  msgRow:     { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { flexDirection: 'row-reverse' },

  aiAvatar: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.iconPurple,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 2, flexShrink: 0,
  },

  bubble: {
    maxWidth: '78%', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  aiBubble: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
  },
  bubbleText:     { fontSize: 14, color: colors.dark, lineHeight: 20 },
  userBubbleText: { color: '#fff' },

  // Suggestions
  suggestWrap: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  suggestChip: {
    backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1.5, borderColor: '#E8E4F5',
    paddingHorizontal: 14, paddingVertical: 9,
    alignSelf: 'flex-start',
  },
  suggestText: { fontSize: 13, fontWeight: '600', color: colors.primary },

  // Input
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: '#F1F5F9',
  },
  input: {
    flex: 1, backgroundColor: colors.bg, borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 14, color: colors.dark, maxHeight: 100,
    borderWidth: 1.5, borderColor: '#E8E4F5',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
})
