import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';

import { router } from 'expo-router';

// Your laptop IP address
const API_URL = 'http://192.168.1.2:5000';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    // Password validation
    if (password.length < 8) {
      Alert.alert(
        'Error',
        'Password must contain at least 8 characters'
      );
      return;
    }

    // Confirm password
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      console.log('Connecting to:', `${API_URL}/signup`);

      const response = await fetch(`${API_URL}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password,
        }),
      });

      const responseText = await response.text();

      console.log('Signup status:', response.status);
      console.log('Signup response:', responseText);

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        Alert.alert(
          'Server Error',
          'Unexpected response from backend.'
        );
        return;
      }

      if (!response.ok) {
        Alert.alert(
          'Signup Failed',
          data.message || 'Unable to create account'
        );
        return;
      }

      Alert.alert(
        'Success',
        'Account created successfully!',
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/year'),
          },
        ]
      );

    } catch (error) {
      console.error('Signup connection error:', error);

      Alert.alert(
        'Connection Error',
        'Cannot connect to backend. Make sure your server is running on port 5000.'
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>StudyKaro</Text>

        <Text style={styles.heading}>Create Account</Text>

        <Text style={styles.subtitle}>
          Start your learning journey today
        </Text>

        <TextInput
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          style={styles.input}
          editable={!loading}
        />

        <TextInput
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          editable={!loading}
        />

        <TextInput
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          style={styles.input}
          editable={!loading}
        />

        <TextInput
          placeholder="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          style={styles.input}
          editable={!loading}
        />

        <Pressable
          onPress={handleSignup}
          disabled={loading}
          style={({ pressed }) => [
            styles.signupButton,
            pressed && styles.buttonPressed,
            loading && styles.buttonDisabled,
          ]}
        >
          <Text style={styles.signupButtonText}>
            {loading ? 'Creating Account...' : 'Sign Up'}
          </Text>
        </Pressable>

        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>
            Already have an account?
          </Text>

          <Pressable
            onPress={() => router.replace('/explore')}
            disabled={loading}
          >
            <Text style={styles.loginLink}>Login</Text>
          </Pressable>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 25,
  },

  title: {
    fontSize: 34,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#171717',
    marginBottom: 35,
  },

  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#171717',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: '#777777',
    marginBottom: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: '#FFFFFF',
  },

  signupButton: {
    backgroundColor: '#FFB6C1',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    alignItems: 'center',
  },

  buttonPressed: {
    opacity: 0.8,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  signupButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#171717',
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
    gap: 5,
  },

  loginText: {
    color: '#777777',
    fontSize: 14,
  },

  loginLink: {
    color: '#171717',
    fontSize: 15,
    fontWeight: 'bold',
  },
});