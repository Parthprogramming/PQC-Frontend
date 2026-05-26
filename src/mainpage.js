import React, { useState, useRef } from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';



function generateId() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function passwordStrength(pw) {
  if (pw.length < 8) return 'weak';
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNum = /[0-9]/.test(pw);
  const hasSym = /[^A-Za-z0-9]/.test(pw);
  const score = [hasUpper, hasLower, hasNum, hasSym].filter(Boolean).length;
  if (pw.length >= 16 && score === 4) return 'strong';
  if (pw.length >= 10 && score >= 3) return 'medium';
  return 'weak';
}

function generateSecurePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  return Array.from({ length: 20 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
}

// ── Sub-components ────────────────────────────────────────────────────────────

const StrengthBadge = ({ strength }) => {
  const cfg = {
    weak: { label: 'WEAK', color: '#FF4B6E' },
    medium: { label: 'MEDIUM', color: '#FFB347' },
    strong: { label: 'STRONG', color: '#00E5A0' },
  }[strength];
  return (
    <View style={[styles.strengthBadge, { borderColor: cfg.color }]}>
      <View style={[styles.strengthDot, { backgroundColor: cfg.color }]} />
      <Text style={[styles.strengthLabel, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
};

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

const TitleDropdown = ({ selectedTitle, form, setForm, titleDropdownOpen, setTitleDropdownOpen, setSelectedTitle, error }) => {
  const isCustom = selectedTitle === 'Custom';

  if (isCustom) {
    // Custom selected → switch to text input
    return (
      <View>
        <View style={styles.dropdownSelected}>
          <TextInput
            style={[styles.input, { flex: 1, borderColor: error ? '#FF4B6E' : BORDER }]}
            placeholder="Type your custom title…"
            placeholderTextColor={MUTED}
            autoFocus
            value={form.title}
            onChangeText={t => setForm(f => ({ ...f, title: t }))}
          />
          {/* Allow going back to the dropdown */}
          <TouchableOpacity
            style={styles.dropdownChevronBtn}
            onPress={() => {
              setSelectedTitle(null);
              setForm(f => ({ ...f, title: '' }));
            }}
          >
            <Text style={{ color: MUTED, fontSize: 18 }}>↩</Text>
          </TouchableOpacity>
        </View>
        <Text style={{ fontSize: 10, color: MUTED, marginTop: 4 }}>
          Tap ↩ to go back to the list
        </Text>
      </View>
    );
  }

  return (
    <View>
      {/* The "selected value" button — tapping it opens/closes the list */}
      <TouchableOpacity
        style={[
          styles.input,
          styles.dropdownSelected,
          error && styles.inputError,
        ]}
        onPress={() => setTitleDropdownOpen(o => !o)}
        activeOpacity={0.8}
      >
        <Text style={{ color: selectedTitle ? TEXT : MUTED, fontSize: 15, flex: 1 }}>
          {selectedTitle ?? 'Select a credential type…'}
        </Text>
        <Text style={{ color: MUTED, fontSize: 12 }}>
          {titleDropdownOpen ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {/* The dropdown list — only rendered when open */}
      {titleDropdownOpen && (
        <View style={styles.dropdownList}>
          {TITLE_OPTIONS.map(option => (
            <TouchableOpacity
              key={option}
              style={[
                styles.dropdownItem,
                option === 'Custom' && styles.dropdownCustomItem,
              ]}
              onPress={() => {
                setSelectedTitle(option);
                setTitleDropdownOpen(false);
                // For non-custom options, write the value directly into form
                if (option !== 'Custom') {
                  setForm(f => ({ ...f, title: option }));
                } else {
                  setForm(f => ({ ...f, title: '' })); // user will type it
                }
              }}
              activeOpacity={0.75}
            >
              <Text style={[
                styles.dropdownItemText,
                option === 'Custom' && { color: TEAL },
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

// ── Main App ──────────────────────────────────────────────────────────────────

const TITLE_OPTIONS = [
  'Login Credential',
  'Bank Account',
  'Payment Card',
  'Utility Bill',
  'Secure Note',
  'Identity Document',
  'API / Developer Key',
  'WiFi Credential',
  'Crypto Wallet',
  'Custom',
];

function PasswordPage() {
  
  const insets = useSafeAreaInsets();

  const [credentials, setCredentials] = useState([
    // {
    //   id: 'DEMO01',
    //   name: 'GitHub',
    //   password: 'Gh!Pq9#xK2mZ@wRv',
    //   description: 'Work account – main org',
    //   createdAt: new Date(),
    //   strength: 'strong',
    // },
    // {
    //   id: 'DEMO02',
    //   name: 'AWS Console',
    //   password: 'aws-secret',
    //   description: '',
    //   createdAt: new Date(),
    //   strength: 'weak',
    // },
  ]);

  const [modalVisible, setModalVisible] = useState(false);
  const [viewModal, setViewModal] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', password: '', description: '', title: '' });
  const [titleDropdownOpen, setTitleDropdownOpen] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();

  const openAddModal = () => {
    setForm({ name: '', password: '', description: '', title: '' });
    setFormErrors({});
    setShowPassword(false);
    setSelectedTitle(null);
    setTitleDropdownOpen(false);
    setModalVisible(true);
    Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  };

  const closeModal = () => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      setModalVisible(false)
    );
  };

  const handleSave = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = 'Please select a credential type';
    if (!form.name.trim()) errors.name = 'Name is required';
    if (!form.password.trim()) errors.password = 'Password is required';
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }

    const newCred = {
      id: generateId(),
      name: form.name.trim(),
      password: form.password,
      description: form.description.trim(),
      createdAt: new Date(),
      strength: passwordStrength(form.password),
    };  
    setCredentials(prev => [newCred, ...prev]);
    closeModal();
  };

  const handleDelete = id => {
    Alert.alert('Delete Credential', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setCredentials(prev => prev.filter(c => c.id !== id));
          setViewModal(null);
        },
      },
    ]);
  };

  

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <HexPattern />
      <StatusBar barStyle="light-content" backgroundColor="#080C14" />
      

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>POST-QUANTUM SECURED</Text>
          <Text style={styles.headerTitle}>PQC Vault</Text>
        </View>
        <View style={styles.headerRight}>
         
          <TouchableOpacity style={styles.addButton} onPress={openAddModal} activeOpacity={0.8}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Stats Bar ── */}
      <View style={styles.statsBar}>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
    <Text style={{ color: '#00E5A0' }}>Register</Text>
  </TouchableOpacity>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{credentials.length}</Text>
          <Text style={styles.statLabel}>STORED</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: '#00E5A0' }]}>
            {credentials.filter(c => c.strength === 'strong').length}
          </Text>
          <Text style={styles.statLabel}>STRONG</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: '#FF4B6E' }]}>
            {credentials.filter(c => c.strength === 'weak').length}
          </Text>
          <Text style={styles.statLabel}>AT RISK</Text>
        </View>
      </View>

      {/* ── Credential List ── */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {credentials.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔐</Text>
            <Text style={styles.emptyText}>No credentials stored yet</Text>
            <Text style={styles.emptySubtext}>Tap + to add your first entry</Text>
          </View>
        )}
        {credentials.map(cred => (
          <TouchableOpacity
            key={cred.id}
            style={styles.card}
            onPress={() => {
              setShowPassword(false);
              setViewModal(cred);
            }}
            activeOpacity={0.75}
          >
            <View style={styles.cardLeft}>
              <View style={styles.cardAvatar}>
                
                <Text style={styles.cardAvatarText}>{cred.name[0].toUpperCase()}</Text>
              </View>
              <View>
                <Text style={styles.cardName}>{cred.name}</Text>
                {!!cred.description && (
                  <Text style={styles.cardDesc} numberOfLines={1}>
                    {cred.description}
                  </Text>
                )}
                <Text style={styles.cardId}>ID: {cred.id}</Text>
              </View>
            </View>
            <StrengthBadge strength={cred.strength} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      

      {/* ── Add Credential Modal ── */}
      <Modal visible={modalVisible} transparent animationType="none" onRequestClose={closeModal}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboard}
          >
            <View style={styles.modalSheet}>
  {/* Modal Header stays OUTSIDE the scroll — always visible */}
  <View style={styles.modalHeader}>
    <View>
      <Text style={styles.modalTitle}>New Credential</Text>
    </View>
    <TouchableOpacity onPress={closeModal} style={styles.modalClose}>
      <Text style={styles.modalCloseText}>✕</Text>
    </TouchableOpacity>
  </View>

  {/* Everything else scrolls */}
  <ScrollView
    showsVerticalScrollIndicator={false}
    keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ paddingBottom: 8 }}
  >
    {/* Title Dropdown */}
    <Text style={styles.fieldLabel}>
      TITLE <Text style={styles.required}>*</Text>
    </Text>
    <TitleDropdown
      selectedTitle={selectedTitle}
      form={form}
      setForm={setForm}
      titleDropdownOpen={titleDropdownOpen}
      setTitleDropdownOpen={setTitleDropdownOpen}
      setSelectedTitle={setSelectedTitle}
      error={formErrors.title}
    />
    {formErrors.title && <Text style={styles.errorText}>{formErrors.title}</Text>}

    {/* Name */}
    <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
      NAME <Text style={styles.required}>*</Text>
    </Text>
    <TextInput
      style={[styles.input, formErrors.name && styles.inputError]}
      placeholder="e.g. GitHub, AWS, Email…"
      placeholderTextColor="#3A4560"
      value={form.name}
      onChangeText={t => {
        setForm(f => ({ ...f, name: t }));
        setFormErrors(e => ({ ...e, name: undefined }));
      }}
    />
    {formErrors.name && <Text style={styles.errorText}>{formErrors.name}</Text>}

    {/* Password */}
    <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
      PASSWORD <Text style={styles.required}>*</Text>
    </Text>
    <View style={styles.passwordRow}>
      <TextInput
        style={[styles.input, styles.passwordInput, formErrors.password && styles.inputError]}
        placeholder="Enter or generate…"
        placeholderTextColor="#3A4560"
        secureTextEntry={!showPassword}
        value={form.password}
        onChangeText={t => {
          setForm(f => ({ ...f, password: t }));
          setFormErrors(e => ({ ...e, password: undefined }));
        }}
      />
      <TouchableOpacity
        style={styles.eyeButton}
        onPress={() => setShowPassword(v => !v)}
      >
        <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
      </TouchableOpacity>
    </View>
    {formErrors.password && <Text style={styles.errorText}>{formErrors.password}</Text>}

    {/* Strength indicator */}
    {form.password.length > 0 && (
      <View style={styles.strengthRow}>
        <StrengthBadge strength={passwordStrength(form.password)} />
        <TouchableOpacity
          onPress={() => setForm(f => ({ ...f, password: generateSecurePassword() }))}
          style={styles.generateBtn}
        >
          <Text style={styles.generateBtnText}>⚡ Generate Strong</Text>
        </TouchableOpacity>
      </View>
    )}
    {form.password.length === 0 && (
      <TouchableOpacity
        onPress={() => setForm(f => ({ ...f, password: generateSecurePassword() }))}
        style={[styles.generateBtn, { marginTop: 8 }]}
      >
        <Text style={styles.generateBtnText}>⚡ Generate Strong Password</Text>
      </TouchableOpacity>
    )}

    {/* Description */}
    <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
      DESCRIPTION <Text style={styles.optional}>(optional)</Text>
    </Text>
    <TextInput
      style={[styles.input, styles.textArea]}
      placeholder="Notes, hints, account type…"
      placeholderTextColor="#3A4560"
      multiline
      numberOfLines={3}
      value={form.description}
      onChangeText={t => setForm(f => ({ ...f, description: t }))}
    />

    {/* Save */}
    <TouchableOpacity style={styles.saveButton} onPress={handleSave} activeOpacity={0.85}>
      <Text style={styles.saveButtonText}>ENCRYPT & SAVE</Text>
    </TouchableOpacity>
  </ScrollView>
</View>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>

      {/* ── View Credential Modal ── */}
      <Modal
        visible={!!viewModal}
        transparent
        animationType="slide"
        onRequestClose={() => setViewModal(null)}
      >
        {viewModal && (
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { paddingTop: 8 }]}>
              <View style={styles.modalDragHandle} />
              <View style={styles.modalHeader}>
                <View style={styles.viewAvatarRow}>
                  <View style={[styles.cardAvatar, styles.viewAvatar]}>
                    <Text style={[styles.cardAvatarText, { fontSize: 22 }]}>
                      {viewModal.name[0].toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.modalTitle}>{viewModal.name}</Text>
                    <Text style={styles.modalSubtitle}>ID: {viewModal.id}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setViewModal(null)} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <StrengthBadge strength={viewModal.strength} />

              <Text style={[styles.fieldLabel, { marginTop: 20 }]}>PASSWORD</Text>
              <View style={styles.passwordRow}>
                <Text style={[styles.input, styles.passwordDisplay, { flex: 1 }]}>
                  {showPassword
                    ? viewModal.password
                    : '•'.repeat(viewModal.password.length)}
                </Text>
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(v => !v)}
                >
                  <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
                </TouchableOpacity>
              </View>

              {!!viewModal.description && (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>DESCRIPTION</Text>
                  <View style={styles.descBox}>
                    <Text style={styles.descBoxText}>{viewModal.description}</Text>
                  </View>
                </>
              )}

              <View style={styles.viewActions}>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(viewModal.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.deleteButtonText}>DELETE</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );

  
}



// ── Styles ────────────────────────────────────────────────────────────────────

const TEAL = '#00E5A0';
const BG = '#080C14';
const SURFACE = '#0E1525';
const SURFACE2 = '#131C30';
const BORDER = '#1C2A45';
const TEXT = '#E8EEF8';
const MUTED = '#5A6A8A';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // Dropdown
dropdownSelected: {
  flexDirection: 'row',
  alignItems: 'center',
},
dropdownChevronBtn: {
  paddingHorizontal: 12,
  justifyContent: 'center',
  alignItems: 'center',
},
dropdownList: {
  backgroundColor: SURFACE,
  borderWidth: 1,
  borderColor: BORDER,
  borderRadius: 12,
  marginTop: 4,
  overflow: 'hidden',
},
dropdownItem: {
  paddingHorizontal: 16,
  paddingVertical: 13,
  borderBottomWidth: 1,
  borderBottomColor: BORDER,
},
dropdownCustomItem: {
  borderBottomWidth: 0,   // last item — no bottom border
  backgroundColor: '#0A1F14',
},
dropdownItemText: {
  color: TEXT,
  fontSize: 15,
},

  // Hex background
  hexContainer: { position: 'absolute', top: 0, left: 0, right: 0, height: 280, overflow: 'hidden' },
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerEyebrow: { fontSize: 10, letterSpacing: 2, color: TEAL, fontWeight: '700', marginBottom: 2 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: TEXT, letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pqcBadge: {
    backgroundColor: '#0A1F14',
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pqcBadgeText: { fontSize: 9, color: TEAL, fontWeight: '700', letterSpacing: 1 },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: TEAL,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: { fontSize: 24, color: BG, fontWeight: '300', lineHeight: 28 },

  // Stats
  statsBar: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: SURFACE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 14,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 22, fontWeight: '800', color: TEXT },
  statLabel: { fontSize: 9, color: MUTED, letterSpacing: 1.5, marginTop: 2, fontWeight: '600' },
  statDivider: { width: 1, backgroundColor: BORDER, marginVertical: 4 },

  // List
  list: { flex: 1, paddingHorizontal: 24 },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 17, color: TEXT, fontWeight: '600' },
  emptySubtext: { fontSize: 13, color: MUTED, marginTop: 4 },

  // Card
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  cardAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#0A1F14',
    borderWidth: 1,
    borderColor: TEAL,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardAvatarText: { fontSize: 16, fontWeight: '800', color: TEAL },
  cardName: { fontSize: 15, fontWeight: '700', color: TEXT, marginBottom: 2 },
  cardDesc: { fontSize: 12, color: MUTED, maxWidth: 180 },
  cardId: { fontSize: 10, color: '#2A3A58', marginTop: 2, letterSpacing: 0.5 },

  // Strength badge
  strengthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  strengthDot: { width: 6, height: 6, borderRadius: 3 },
  strengthLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(4,7,14,0.85)',
    justifyContent: 'flex-end',
  },
  modalKeyboard: { justifyContent: 'flex-end' },
modalSheet: {
  backgroundColor: SURFACE2,
  borderTopLeftRadius: 28,
  borderTopRightRadius: 28,
  borderWidth: 1,
  borderColor: BORDER,
  padding: 24,
  paddingBottom: 36,
  maxHeight: '90%', // ← never taller than 90% of screen
},
  modalDragHandle: {
    width: 36,
    height: 4,
    backgroundColor: BORDER,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: TEXT, letterSpacing: -0.3 },
  modalSubtitle: { fontSize: 11, color: TEAL, marginTop: 3, letterSpacing: 0.5 },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#1A2540',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: { color: MUTED, fontSize: 13, fontWeight: '700' },

  // Form
  fieldLabel: { fontSize: 10, fontWeight: '700', color: MUTED, letterSpacing: 1.5, marginBottom: 8 },
  required: { color: '#FF4B6E' },
  optional: { color: '#2A3A58', fontWeight: '400', letterSpacing: 0 },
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
  textArea: { height: 80, textAlignVertical: 'top', paddingTop: 12 },
  errorText: { fontSize: 11, color: '#FF4B6E', marginTop: 5 },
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
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  generateBtn: {
    backgroundColor: '#0A1F14',
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  generateBtnText: { fontSize: 12, color: TEAL, fontWeight: '700' },
  saveButton: {
    marginTop: 24,
    backgroundColor: TEAL,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveButtonText: { fontSize: 14, fontWeight: '800', color: BG, letterSpacing: 2 },

  // View modal
  viewAvatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  viewAvatar: { width: 52, height: 52, borderRadius: 14 },
  passwordDisplay: {
    paddingVertical: 13,
    letterSpacing: 2,
    fontSize: 16,
    fontWeight: '600',
  },
  descBox: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
    marginTop: 8,
  },
  descBoxText: { color: TEXT, fontSize: 14, lineHeight: 20 },
  viewActions: { marginTop: 24 },
  deleteButton: {
    borderWidth: 1,
    borderColor: '#FF4B6E',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  deleteButtonText: { fontSize: 13, fontWeight: '800', color: '#FF4B6E', letterSpacing: 2 },
});

export default PasswordPage;