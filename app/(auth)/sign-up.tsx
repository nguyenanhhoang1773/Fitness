import { useState, useCallback } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native'
import { useSignUp, useOAuth } from '@clerk/clerk-expo'
import { Link } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'

WebBrowser.maybeCompleteAuthSession()

type Step = 'form' | 'verify'

export default function SignUpScreen() {
  const { signUp, setActive, isLoaded } = useSignUp()
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' })

  const [step, setStep] = useState<Step>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSignUp = async () => {
    if (!isLoaded) return
    setLoading(true)
    setError('')
    try {
      const firstName = name.split(' ')[0]
      const lastName = name.split(' ').slice(1).join(' ') || ''
      await signUp.create({ emailAddress: email, password, firstName, lastName })
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      setStep('verify')
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage ?? err.errors?.[0]?.message ?? 'Đăng ký thất bại')
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async () => {
    if (!isLoaded) return
    setLoading(true)
    setError('')
    try {
      const result = await signUp.attemptEmailAddressVerification({ code })
      await setActive({ session: result.createdSessionId })
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage ?? err.errors?.[0]?.message ?? 'Mã xác nhận không đúng')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignUp = useCallback(async () => {
    setGoogleLoading(true)
    setError('')
    try {
      const { createdSessionId, setActive: sa } = await startOAuthFlow({
        redirectUrl: Linking.createURL('/'),
      })
      if (createdSessionId) await sa!({ session: createdSessionId })
    } catch {
      setError('Đăng ký Google thất bại. Vui lòng thử lại.')
    } finally {
      setGoogleLoading(false)
    }
  }, [startOAuthFlow])

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Hero */}
          <LinearGradient colors={['#7C5CFC', '#A78BFA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.logoCircle}>
              <Ionicons name={step === 'verify' ? 'mail' : 'person-add'} size={38} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>{step === 'verify' ? 'Xác nhận email' : 'Tạo tài khoản'}</Text>
            <Text style={styles.heroSub}>
              {step === 'verify'
                ? `Mã xác nhận đã gửi đến ${email}`
                : 'Bắt đầu hành trình sức khoẻ hôm nay'
              }
            </Text>
          </LinearGradient>

          {/* Card */}
          <View style={styles.card}>

            {step === 'form' ? (
              <>
                {/* Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Họ và tên</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="person-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Nguyễn Văn A"
                      placeholderTextColor={colors.textMuted}
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                    />
                  </View>
                </View>

                {/* Email */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="your@email.com"
                      placeholderTextColor={colors.textMuted}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                </View>

                {/* Password */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mật khẩu</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Tối thiểu 8 ký tự"
                      placeholderTextColor={colors.textMuted}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(p => !p)} hitSlop={8}>
                      <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, (loading || !isLoaded) && styles.btnDisabled]}
                  onPress={handleSignUp}
                  disabled={loading || !isLoaded}
                  activeOpacity={0.85}
                >
                  {loading
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.primaryBtnText}>Đăng ký</Text>
                  }
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>hoặc tiếp tục với</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Google */}
                <TouchableOpacity
                  style={[styles.googleBtn, googleLoading && styles.btnDisabled]}
                  onPress={handleGoogleSignUp}
                  disabled={googleLoading}
                  activeOpacity={0.85}
                >
                  {googleLoading
                    ? <ActivityIndicator color={colors.dark} />
                    : <>
                        <View style={styles.googleIconWrap}>
                          <Text style={styles.googleG}>G</Text>
                        </View>
                        <Text style={styles.googleBtnText}>Tiếp tục với Google</Text>
                      </>
                  }
                </TouchableOpacity>
              </>
            ) : (
              /* Verification step */
              <>
                <View style={styles.verifyInfo}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                  <Text style={styles.verifyInfoText}>Kiểm tra hộp thư và nhập mã 6 chữ số</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mã xác nhận</Text>
                  <View style={[styles.inputWrap, styles.codeInputWrap]}>
                    <Ionicons name="key-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, styles.codeInput]}
                      placeholder="000000"
                      placeholderTextColor={colors.textMuted}
                      value={code}
                      onChangeText={setCode}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, (loading || !isLoaded) && styles.btnDisabled]}
                  onPress={handleVerify}
                  disabled={loading || !isLoaded}
                  activeOpacity={0.85}
                >
                  {loading
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.primaryBtnText}>Xác nhận</Text>
                  }
                </TouchableOpacity>

                <TouchableOpacity style={styles.backBtn} onPress={() => { setStep('form'); setError('') }}>
                  <Ionicons name="arrow-back" size={16} color={colors.textMuted} />
                  <Text style={styles.backBtnText}>Quay lại</Text>
                </TouchableOpacity>
              </>
            )}

            {/* Footer */}
            {step === 'form' && (
              <View style={styles.footer}>
                <Text style={styles.footerText}>Đã có tài khoản? </Text>
                <Link href="/(auth)/sign-in" asChild>
                  <TouchableOpacity>
                    <Text style={styles.link}>Đăng nhập</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#7C5CFC' },
  scroll: { flexGrow: 1, backgroundColor: colors.bg },

  hero: {
    paddingTop: 48,
    paddingBottom: 40,
    alignItems: 'center',
    gap: 10,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '400',
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  card: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -16,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
  },

  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.dark,
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    borderWidth: 1.5,
    borderColor: '#E8E4F5',
    gap: 10,
  },
  codeInputWrap: { justifyContent: 'center' },
  inputIcon: { flexShrink: 0 },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.dark,
    fontWeight: '400',
  },
  codeInput: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 6,
    textAlign: 'center',
  },

  verifyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  verifyInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#166534',
    fontWeight: '500',
  },

  errorText: {
    fontSize: 13,
    color: colors.error,
    marginBottom: 12,
    marginTop: -4,
    fontWeight: '500',
  },

  primaryBtn: {
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  btnDisabled: { opacity: 0.65 },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },

  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    padding: 8,
  },
  backBtnText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '500',
  },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E8E4F5',
  },
  dividerText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },

  googleBtn: {
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: '#E8E4F5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  googleIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F0F4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4285F4',
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  link: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
})
