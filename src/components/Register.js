/**
 * PQC Vault - Register Screen
 * Matches the design language of mainpage.js
 */

import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

// ── Design Tokens (same as mainpage) ─────────────────────────────────────────
const TEAL = '#00E5A0';
const BG = '#080C14';
const SURFACE = '#0E1525';
const SURFACE2 = '#131C30';
const BORDER = '#1C2A45';
const TEXT = '#E8EEF8';
const MUTED = '#5A6A8A';

// ── HexPattern background (reused from mainpage) ──────────────────────────────
const HexPattern = () => (
  <View style={styles.hexContainer} pointerEvents="none">
    {[...Array(12)].map((_, i) => (
      <View
        key={i}
        style={[
          styles.hexCell,
          {
            top: Math.floor(i / 4) * 70 + (i % 2 === 0 ? 0 : 35),
            left: (i % 4) * 72,
            opacity: 0.04 + (i % 3) * 0.02,
          },
        ]}
      />
    ))}
  </View>
);

// ── Register Screen ───────────────────────────────────────────────────────────
const Register = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [strength, setStrength] = useState({ level: null, score: 0, tips: [] });

  const validate = () => {
    const errors = {};
    if (!form.username.trim())
      errors.username = 'Username is required';
    if (!form.email.trim())
      errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errors.email = 'Enter a valid email address';
    if (!form.password.trim()) errors.password = 'Password is required';
    else if (strength.level !== 'strong')

      errors.password = 'Password must be STRONG to create a vault account';

    return errors;
  };

  function passwordStrength(pw) {
    if (!pw) return { level: null, score: 0, tips: [] };

    let score = 0;
    const tips = [];

    
    // Character variety
    if (/[A-Z]/.test(pw)) score += 1;
    else tips.push('Add uppercase letters');
    if (/[a-z]/.test(pw)) score += 1;
    else tips.push('Add lowercase letters');
    if (/[0-9]/.test(pw)) score += 1;
    else tips.push('Add numbers');
    if (/[^A-Za-z0-9]/.test(pw)) score += 2;
    else tips.push('Add symbols (!@#$...)');

    // Penalize patterns — this is what makes it HARD to game
    if (/(.)\1{2,}/.test(pw)) {
      score -= 2;
      tips.push('Avoid repeated characters (aaa)');
    }
    if (/^[A-Za-z]+\d+$/.test(pw)) {
      score -= 1;
      tips.push('Avoid simple word+number pattern');
    }
    if (/012|123|234|345|456|567|678|789|890|abc|qwe|asd/i.test(pw)) {
      score -= 2;
      tips.push('Avoid sequential patterns (123, abc)');
    }

    // Final thresholds — require HIGH score for strong
    if (score >= 7) return { level: 'strong', score, tips };
    if (score >= 5) return { level: 'medium', score, tips };
    return { level: 'weak', score, tips };
  }

  const handleRegister = () => {
    const errors = validate();
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }
    // TODO: wire up your API call here
    Alert.alert('Success', `Welcome, ${form.username}!`);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <HexPattern />
      <StatusBar barStyle="light-content" backgroundColor={BG} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>POST-QUANTUM SECURED</Text>
          <Text style={styles.headerTitle}>Create Account</Text>
        </View>
        <View style={styles.pqcBadge}>
          <Text style={styles.pqcBadgeText}>KYBER-1024</Text>
        </View>
      </View>

      {/* ── Form ── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.formContainer,
            { paddingBottom: insets.bottom + 40 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Info card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>🔐</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Encrypted Registration</Text>
              <Text style={styles.infoSubtitle}>
                Your credentials are secured with post-quantum cryptography
              </Text>
            </View>
          </View>

          {/* ── Username ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              USERNAME <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, formErrors.username && styles.inputError]}
              placeholder="e.g. vault_user_01"
              placeholderTextColor={MUTED}
              value={form.username}
              onChangeText={v => {
                setForm(f => ({ ...f, username: v }));
                setFormErrors(e => ({ ...e, username: '' }));
              }}
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            {!!formErrors.username && (
              <Text style={styles.errorText}>{formErrors.username}</Text>
            )}
          </View>

          {/* ── Password ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              PASSWORD <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.passwordRow}>
              <TextInput
                ref={passwordRef}
                style={[
                  styles.input,
                  styles.passwordInput,
                  formErrors.password && styles.inputError,
                ]}
                placeholder="Min. 8 characters"
                placeholderTextColor={MUTED}
                value={form.password}
                onChangeText={v => {
                  setForm(f => ({ ...f, password: v }));
                  setFormErrors(e => ({ ...e, password: '' }));
                  setStrength(passwordStrength(v)); // ← add this line
                }}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
              {form.password.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  {/* Segmented bar */}
                  <View
                    style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}
                  >
                    {['weak', 'medium', 'strong'].map((lvl, i) => {
                      const active =
                        (lvl === 'weak' &&
                          ['weak', 'medium', 'strong'].includes(
                            strength.level,
                          )) ||
                        (lvl === 'medium' &&
                          ['medium', 'strong'].includes(strength.level)) ||
                        (lvl === 'strong' && strength.level === 'strong');
                      const color = {
                        weak: '#FF4B6E',
                        medium: '#FFB347',
                        strong: '#00E5A0',
                      }[lvl];
                      return (
                        <View
                          key={lvl}
                          style={{
                            flex: 1,
                            height: 4,
                            borderRadius: 2,
                            backgroundColor: active ? color : '#1C2A45',
                          }}
                        />
                      );
                    })}
                  </View>

                  {/* Label */}
                  {strength.level && (
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        letterSpacing: 1.5,
                        color: {
                          weak: '#FF4B6E',
                          medium: '#FFB347',
                          strong: '#00E5A0',
                        }[strength.level],
                        marginBottom: 6,
                      }}
                    >
                      {strength.level.toUpperCase()}
                    </Text>
                  )}

                  {/* Tips */}
                  {strength.tips.slice(0, 2).map((tip, i) => (
                    <Text
                      key={i}
                      style={{
                        fontSize: 11,
                        color: '#5A6A8A',
                        marginBottom: 2,
                      }}
                    >
                      · {tip}
                    </Text>
                  ))}
                </View>
              )}
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(p => !p)}
                activeOpacity={0.7}
              >
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>
            {!!formErrors.password && (
              <Text style={styles.errorText}>{formErrors.password}</Text>
            )}
          </View>

          {/* ── Email ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              EMAIL <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              ref={emailRef}
              style={[styles.input, formErrors.email && styles.inputError]}
              placeholder="you@example.com"
              placeholderTextColor={MUTED}
              value={form.email}
              onChangeText={v => {
                setForm(f => ({ ...f, email: v }));
                setFormErrors(e => ({ ...e, email: '' }));
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            {!!formErrors.email && (
              <Text style={styles.errorText}>{formErrors.email}</Text>
            )}
          </View>

          {/* ── Register Button ── */}
          <TouchableOpacity
            style={styles.registerButton}
            onPress={handleRegister}
            activeOpacity={0.85}
          >
            <Text style={styles.registerButtonText}>CREATE VAULT ACCOUNT</Text>
          </TouchableOpacity>

          {/* ── Login Link ── */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // Hex background
  hexContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    overflow: 'hidden',
  },
  hexCell: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 8,
    transform: [{ rotate: '30deg' }],
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: { fontSize: 18, color: TEAL, fontWeight: '700' },
  headerEyebrow: {
    fontSize: 10,
    letterSpacing: 2,
    color: TEAL,
    fontWeight: '700',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: TEXT,
    letterSpacing: -0.5,
  },
  pqcBadge: {
    backgroundColor: '#0A1F14',
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pqcBadgeText: {
    fontSize: 9,
    color: TEAL,
    fontWeight: '700',
    letterSpacing: 1,
  },

  // Form container
  formContainer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },

  // Info card
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0A1F14',
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
  },
  infoIcon: { fontSize: 24 },
  infoTitle: { fontSize: 13, fontWeight: '700', color: TEXT, marginBottom: 3 },
  infoSubtitle: { fontSize: 11, color: MUTED, lineHeight: 16 },

  // Fields
  fieldGroup: { marginBottom: 20 },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: MUTED,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  required: { color: '#FF4B6E' },
  input: {
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: TEXT,
    fontSize: 15,
  },
  inputError: { borderColor: '#FF4B6E' },
  errorText: { fontSize: 11, color: '#FF4B6E', marginTop: 5 },

  // Password row
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passwordInput: { flex: 1 },
  eyeButton: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeIcon: { fontSize: 18 },

  // Register button
  registerButton: {
    marginTop: 8,
    backgroundColor: TEAL,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: BG,
    letterSpacing: 2,
  },

  // Login link
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginText: { fontSize: 13, color: MUTED },
  loginLink: { fontSize: 13, color: TEAL, fontWeight: '700' },
});

export default Register;
