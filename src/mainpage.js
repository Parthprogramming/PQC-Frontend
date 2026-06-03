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
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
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
  const chars =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  return Array.from(
    { length: 20 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join('');
}

// ── Master Password Generator ────────────────────────────────────────────────
const ADJECTIVES = [
  'river', 'mountain', 'golden', 'silent', 'bright', 'swift', 'cool', 'warm',
  'wild', 'gentle', 'strong', 'deep', 'clear', 'dark', 'light', 'soft',
  'sharp', 'thick', 'thin', 'tall', 'short', 'wide', 'narrow', 'heavy',
];

const NOUNS = [
  'candle', 'bridge', 'train', 'forest', 'ocean', 'coffee', 'sunset',
  'sunrise', 'storm', 'thunder', 'lightning', 'shadow', 'crystal', 'diamond',
  'pearl', 'stone', 'steel', 'silver', 'gold', 'bronze', 'copper', 'iron',
  'wind', 'fire', 'water', 'earth', 'sky', 'cloud', 'moon', 'star', 'sun',
];

const VERBS = [
  'running', 'walking', 'flying', 'dancing', 'singing', 'jumping', 'climbing',
  'swimming', 'sailing', 'driving', 'riding', 'racing', 'spinning', 'rolling',
  'sliding', 'gliding', 'soaring', 'diving', 'leaping', 'stepping', 'marching',
];

function generateMasterPassword() {
  const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const verb = VERBS[Math.floor(Math.random() * VERBS.length)];
  
  // Alternate between hyphenated and camelCase
  if (Math.random() > 0.5) {
    return `${adjective}-${noun}-${verb}`;
  } else {
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const year = new Date().getFullYear().toString().slice(-2);
    return `${cap(adjective)}${cap(noun)}${cap(verb)}${year}`;
  }
}

function validateMasterPassword(pw) {
  if (!pw) return { isValid: false, error: 'Master password is required' };
  if (pw.length < 16) return { isValid: false, error: 'Minimum 16 characters' };
  if (pw.length > 22) return { isValid: false, error: 'Maximum 22 characters' };
  
  const hasHyphen = pw.includes('-');
  const hasCamelCase = /[a-z][A-Z]/.test(pw);
  
  if (!hasHyphen && !hasCamelCase) {
    return { isValid: false, error: 'Use multiple words (hyphens or camelCase)' };
  }
  
  return { isValid: true, error: null };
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
      <Text style={[styles.strengthLabel, { color: cfg.color }]}>
        {cfg.label}
      </Text>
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

const TitleDropdown = ({
  selectedTitle,
  form,
  setForm,
  titleDropdownOpen,
  setTitleDropdownOpen,
  setSelectedTitle,
  error,
}) => {
  const isCustom = selectedTitle === 'Custom';

  if (isCustom) {
    // Custom selected → switch to text input
    return (
      <View>
        <View style={styles.dropdownSelected}>
          <TextInput
            style={[
              styles.input,
              { flex: 1, borderColor: error ? '#FF4B6E' : BORDER },
            ]}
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
        <Text
          style={{ color: selectedTitle ? TEXT : MUTED, fontSize: 15, flex: 1 }}
        >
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
              <Text
                style={[
                  styles.dropdownItemText,
                  option === 'Custom' && { color: TEAL },
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

// ── Field Type Dropdown ───────────────────────────────────────────────────────
const FieldTypeDropdown = ({ value, open, setOpen, onSelect, error }) => (
  <View>
    <TouchableOpacity
      style={[
        styles.input,
        styles.dropdownSelected,
        error && styles.inputError,
      ]}
      onPress={() => setOpen(o => !o)}
      activeOpacity={0.8}
    >
      <Text style={{ color: value ? TEXT : MUTED, fontSize: 15, flex: 1 }}>
        {value
          ? (() => {
              const o = FIELD_TYPE_OPTIONS.find(x => x.type === value);
              return `${o.icon}  ${o.label}`;
            })()
          : 'Select field type…'}
      </Text>
      <Text style={{ color: MUTED, fontSize: 12 }}>{open ? '▲' : '▼'}</Text>
    </TouchableOpacity>

    {open && (
      <View style={styles.dropdownList}>
        {FIELD_TYPE_OPTIONS.map((opt, idx) => (
          <TouchableOpacity
            key={opt.type}
            style={[
              styles.dropdownItem,
              idx === FIELD_TYPE_OPTIONS.length - 1 && { borderBottomWidth: 0 },
            ]}
            onPress={() => {
              onSelect(opt.type);
              setOpen(false);
            }}
            activeOpacity={0.75}
          >
            <Text style={styles.dropdownItemText}>
              {opt.icon} {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    )}
  </View>
);

// ── Field Value Input (renders correct input per type) ────────────────────────
const FieldValueInput = ({ fieldType, value, onChange, error }) => {
  const [revealed, setRevealed] = useState(false);
  const isSecret = fieldType === 'password' || fieldType === 'hidden';
  const base = [styles.input, error && styles.inputError];

  if (fieldType === 'multiline') {
    return (
      <TextInput
        style={[...base, styles.textArea]}
        placeholder="Enter value…"
        placeholderTextColor={MUTED}
        multiline
        numberOfLines={4}
        value={value}
        onChangeText={onChange}
      />
    );
  }

  if (isSecret) {
    return (
      <View style={styles.passwordRow}>
        <TextInput
          style={[...base, styles.passwordInput]}
          placeholder={
            fieldType === 'hidden' ? 'Confidential value…' : 'Enter password…'
          }
          placeholderTextColor={MUTED}
          secureTextEntry={!revealed}
          autoCapitalize="none"
          value={value}
          onChangeText={onChange}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setRevealed(v => !v)}
        >
          <Text style={styles.eyeIcon}>{revealed ? '🙈' : '👁'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const kbMap = {
    email: 'email-address',
    phone: 'phone-pad',
    number: 'number-pad',
    otp: 'number-pad',
    url: 'url',
  };
  return (
    <TextInput
      style={base}
      placeholder="Enter value…"
      placeholderTextColor={MUTED}
      keyboardType={kbMap[fieldType] ?? 'default'}
      autoCapitalize={
        ['email', 'url'].includes(fieldType) ? 'none' : 'sentences'
      }
      maxLength={fieldType === 'otp' ? 8 : undefined}
      value={value}
      onChangeText={onChange}
    />
  );
};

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

const FIELD_TYPE_OPTIONS = [
  { type: 'text', label: 'Text', icon: '📝' },
  { type: 'password', label: 'Password', icon: '🔑' },
  { type: 'email', label: 'Email', icon: '📧' },
  { type: 'phone', label: 'Phone Number', icon: '📱' },
  { type: 'number', label: 'Number', icon: '🔢' },
  { type: 'multiline', label: 'Multiline', icon: '📄' },
  { type: 'url', label: 'URL', icon: '🔗' },
  { type: 'date', label: 'Date', icon: '📅' },
  { type: 'otp', label: 'OTP / 2FA Code', icon: '🔐' },
  { type: 'hidden', label: 'Hidden / Confidential', icon: '🫣' },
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
  const [form, setForm] = useState({
    name: '',
    password: '',
    description: '',
    title: '',
  });
  const [titleDropdownOpen, setTitleDropdownOpen] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState(null);
  const [fields, setFields] = useState([
    { id: generateId(), type: '', label: '', value: '' },
  ]);
  const [fieldTypeOpenIdx, setFieldTypeOpenIdx] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  
  // Master Password states
  const [masterPassword, setMasterPassword] = useState('');
  const [generatedMasterPassword, setGeneratedMasterPassword] = useState('');
  const [showMasterPassword, setShowMasterPassword] = useState(false);
  const [masterPasswordEditMode, setMasterPasswordEditMode] = useState(false);
  const [masterPasswordError, setMasterPasswordError] = useState('');
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation();

  const openAddModal = () => {
    setForm({ description: '', title: '' });
    setFields([{ id: generateId(), type: '', label: '', value: '' }]);
    setFormErrors({});
    setShowPassword(false);
    setSelectedTitle(null);
    setTitleDropdownOpen(false);
    
    // Initialize master password
    const generated = generateMasterPassword();
    setGeneratedMasterPassword(generated);
    setMasterPassword(generated);
    setShowMasterPassword(false);
    setMasterPasswordEditMode(false);
    setMasterPasswordError('');
    
    setModalVisible(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setModalVisible(false));
  };

  const handleSave = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = 'Please select a credential type';

    // Every field must have a type selected
    const hasEmptyType = fields.some(f => f.type === '');
    if (hasEmptyType) errors.fields = 'All fields must have a type selected';

    // Validate master password
    const mpValidation = validateMasterPassword(masterPassword);
    if (!mpValidation.isValid) {
      setMasterPasswordError(mpValidation.error);
      return;
    }

    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }

    // Derive display name from first field's label, fallback to title
    const displayName = fields[0]?.label?.trim() || form.title;

    // Find the first password field to compute strength; else mark as N/A
    const pwField = fields.find(f => f.type === 'password');
    const strength = pwField ? passwordStrength(pwField.value) : 'medium';

    const newCred = {
      id: generateId(),
      name: displayName,
      fields, // store all dynamic fields
      description: form.description.trim(),
      createdAt: new Date(),
      strength,
      title: form.title,
      masterPassword: masterPassword, // Add master password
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
          <TouchableOpacity
            style={styles.addButton}
            onPress={openAddModal}
            activeOpacity={0.8}
          >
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
            <Text style={styles.emptySubtext}>
              Tap + to add your first entry
            </Text>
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
                <Text style={styles.cardAvatarText}>
                  {cred.name[0].toUpperCase()}
                </Text>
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
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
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
                <TouchableOpacity
                  onPress={closeModal}
                  style={styles.modalClose}
                >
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
                {formErrors.title && (
                  <Text style={styles.errorText}>{formErrors.title}</Text>
                )}

                {/* Name */}

                {/* ── Dynamic Fields ── */}
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
                  FIELDS <Text style={styles.required}>*</Text>
                </Text>

                {fields.map((field, idx) => (
                  <View key={field.id} style={{ marginBottom: 12 }}>
                    {/* Row: Label input + Field Type Dropdown + Remove button */}
                    <View
                      style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}
                    >
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        placeholder="Label (e.g. Username)"
                        placeholderTextColor={MUTED}
                        value={field.label}
                        onChangeText={t =>
                          setFields(prev =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, label: t } : f,
                            ),
                          )
                        }
                      />
                      {fields.length > 1 && (
                        <TouchableOpacity
                          style={[styles.eyeButton, { borderColor: '#FF4B6E' }]}
                          onPress={() =>
                            setFields(prev => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Text
                            style={{
                              color: '#FF4B6E',
                              fontSize: 16,
                              fontWeight: '700',
                            }}
                          >
                            ✕
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Field Type Dropdown */}
                    <FieldTypeDropdown
                      value={field.type}
                      open={fieldTypeOpenIdx === idx}
                      setOpen={isOpen =>
                        setFieldTypeOpenIdx(isOpen ? idx : null)
                      }
                      onSelect={type =>
                        setFields(prev =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, type, value: '' } : f,
                          ),
                        )
                      }
                    />

                    {/* Value input — only shown once a type is selected */}
                    {field.type !== '' && (
                      <View style={{ marginTop: 6 }}>
                        <FieldValueInput
                          fieldType={field.type}
                          value={field.value}
                          onChange={v =>
                            setFields(prev =>
                              prev.map((f, i) =>
                                i === idx ? { ...f, value: v } : f,
                              ),
                            )
                          }
                        />
                      </View>
                    )}
                  </View>
                ))}

                {/* + Add Field Button */}
                <TouchableOpacity
                  style={[
                    styles.generateBtn,
                    {
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    },
                  ]}
                  onPress={() =>
                    setFields(prev => [
                      ...prev,
                      { id: generateId(), type: '', label: '', value: '' },
                    ])
                  }
                >
                  <Text
                    style={{
                      color: TEAL,
                      fontSize: 18,
                      fontWeight: '700',
                      lineHeight: 20,
                    }}
                  >
                    +
                  </Text>
                  <Text style={styles.generateBtnText}>ADD FIELD</Text>
                </TouchableOpacity>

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

                {/* Master Password */}
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
                  MASTER PASSWORD <Text style={styles.required}>*</Text>
                </Text>
                <Text style={{ fontSize: 11, color: MUTED, marginBottom: 8 }}>
                  16-22 characters, use multiple words (hyphens or camelCase)
                </Text>

                {!masterPasswordEditMode ? (
                  <>
                    {/* Display Mode - Show Generated Password */}
                    <View style={[styles.input, { padding: 12, marginBottom: 8 }]}>
                      <Text style={{ color: TEXT, fontSize: 14, fontWeight: '600', fontFamily: 'monospace' }}>
                        {masterPassword}
                      </Text>
                    </View>

                    {/* Character Count */}
                    <Text style={{ fontSize: 11, color: MUTED, marginBottom: 8 }}>
                      Characters: {masterPassword.length}/16-22
                    </Text>

                    {/* Generate & Modify Buttons */}
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                      <TouchableOpacity
                        style={[styles.generateBtn, { flex: 1 }]}
                        onPress={() => {
                          const newPw = generateMasterPassword();
                          setGeneratedMasterPassword(newPw);
                          setMasterPassword(newPw);
                          setMasterPasswordError('');
                        }}
                      >
                        <Text style={styles.generateBtnText}>🔄 GENERATE NEW</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.generateBtn, { flex: 1 }]}
                        onPress={() => setMasterPasswordEditMode(true)}
                      >
                        <Text style={styles.generateBtnText}>✎ MODIFY</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    {/* Edit Mode - Text Input */}
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                      <TextInput
                        style={[styles.input, { flex: 1 }, masterPasswordError && styles.inputError]}
                        placeholder="Enter master password…"
                        placeholderTextColor={MUTED}
                        value={masterPassword}
                        onChangeText={text => {
                          setMasterPassword(text);
                          const validation = validateMasterPassword(text);
                          setMasterPasswordError(validation.error);
                        }}
                        secureTextEntry={!showMasterPassword}
                      />
                      <TouchableOpacity
                        style={[styles.eyeButton]}
                        onPress={() => setShowMasterPassword(!showMasterPassword)}
                      >
                        <Text style={styles.eyeIcon}>{showMasterPassword ? '🙈' : '👁'}</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Character Count */}
                    <Text style={[{ fontSize: 11, marginBottom: 8 }, 
                      masterPassword.length >= 16 && masterPassword.length <= 22 ? { color: TEAL } : { color: '#FF4B6E' }
                    ]}>
                      Characters: {masterPassword.length}/16-22
                    </Text>

                    {/* Save & Cancel Buttons */}
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                      <TouchableOpacity
                        style={[styles.generateBtn, { flex: 1 }]}
                        onPress={() => {
                          setMasterPasswordEditMode(false);
                          setMasterPassword(generatedMasterPassword);
                          setMasterPasswordError('');
                        }}
                      >
                        <Text style={styles.generateBtnText}>✕ CANCEL</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.generateBtn,
                          { flex: 1 },
                          masterPasswordError && { opacity: 0.5 }
                        ]}
                        onPress={() => {
                          const validation = validateMasterPassword(masterPassword);
                          if (validation.isValid) {
                            setMasterPasswordEditMode(false);
                            setMasterPasswordError('');
                          } else {
                            setMasterPasswordError(validation.error);
                          }
                        }}
                        disabled={!!masterPasswordError}
                      >
                        <Text style={styles.generateBtnText}>💾 SAVE</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                {/* Error Message */}
                {masterPasswordError && (
                  <Text style={[styles.errorText, { marginBottom: 8 }]}>
                    ✕ {masterPasswordError}
                  </Text>
                )}

                {/* Save */}
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  activeOpacity={0.85}
                >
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
                <TouchableOpacity
                  onPress={() => setViewModal(null)}
                  style={styles.modalClose}
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <StrengthBadge strength={viewModal.strength} />

              <Text style={[styles.fieldLabel, { marginTop: 20 }]}>
                PASSWORD
              </Text>
              <View style={styles.passwordRow}>
                <Text
                  style={[styles.input, styles.passwordDisplay, { flex: 1 }]}
                >
                  {showPassword
                    ? viewModal.password
                    : '•'.repeat(viewModal.password.length)}
                </Text>
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(v => !v)}
                >
                  <Text style={styles.eyeIcon}>
                    {showPassword ? '🙈' : '👁'}
                  </Text>
                </TouchableOpacity>
              </View>

              {!!viewModal.description && (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>
                    DESCRIPTION
                  </Text>
                  <View style={styles.descBox}>
                    <Text style={styles.descBoxText}>
                      {viewModal.description}
                    </Text>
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
    borderBottomWidth: 0, // last item — no bottom border
    backgroundColor: '#0A1F14',
  },
  dropdownItemText: {
    color: TEXT,
    fontSize: 15,
  },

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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerEyebrow: {
    fontSize: 10,
    letterSpacing: 2,
    color: TEAL,
    fontWeight: '700',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT,
    letterSpacing: -0.5,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  statLabel: {
    fontSize: 9,
    color: MUTED,
    letterSpacing: 1.5,
    marginTop: 2,
    fontWeight: '600',
  },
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
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: TEXT,
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontSize: 11,
    color: TEAL,
    marginTop: 3,
    letterSpacing: 0.5,
  },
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
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: MUTED,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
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
  saveButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: BG,
    letterSpacing: 2,
  },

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
  deleteButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FF4B6E',
    letterSpacing: 2,
  },
});

export default PasswordPage;
