import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { useState } from 'react';

import { router } from 'expo-router';

const API_URL =
  Platform.OS === 'web'
    ? 'http://localhost:5000'
    : 'http://192.168.1.2:5000';

export default function Explore() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim()) {
      Alert.alert('Validation', 'Please enter your email');
      return;
    }

    if (!password) {
      Alert.alert('Validation', 'Please enter your password');
      return;
    }

    try {
      setLoading(true);

      console.log('Connecting to:', `${API_URL}/login`);

      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const responseText = await response.text();

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        console.error('Invalid server response:', responseText);

        Alert.alert(
          'Server Error',
          'The backend returned an invalid response. Check server.js.'
        );

        return;
      }

      console.log('Login response status:', response.status);
      console.log('Login response:', data);

      if (!response.ok) {
        Alert.alert(
          'Login Failed',
          data.message || 'Invalid email or password.'
        );
        return;
      }

      // Get the logged-in user from the backend.
      const loggedInUser = data.user;

      if (!loggedInUser || loggedInUser.id == null) {
        Alert.alert(
          'Login Error',
          'Login succeeded, but the backend did not return a user ID.'
        );
        return;
      }

      const userId = String(loggedInUser.id);

      console.log('Logged-in user ID:', userId);
      console.log('Academic year:', loggedInUser.year);
      console.log('Branch:', loggedInUser.branch);

      // Navigate according to the user's academic details.
      if (loggedInUser.year && loggedInUser.branch) {
        router.replace({
          pathname: '/home',
          params: {
            userId,
          },
        });
      } else {
        router.replace({
          pathname: '/year',
          params: {
            userId,
          },
        });
      }
    } catch (error) {
      console.error('Login connection error:', error);

      Alert.alert(
        'Connection Error',
        'Cannot connect to the backend. Make sure server.js is running on port 5000.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.appName}>StudyKaro</Text>

      <Text style={styles.tagline}>
        Your learning journey starts here.
      </Text>

      <Text style={styles.heading}>Login</Text>

      <TextInput
        placeholder="Email address"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        editable={!loading}
        style={styles.input}
      />

      <TextInput
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        editable={!loading}
        onSubmitEditing={handleLogin}
        style={styles.input}
      />

      <Pressable
        onPress={handleLogin}
        disabled={loading}
        style={[
          styles.loginButton,
          loading && styles.disabledButton,
        ]}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.loginButtonText}>Login</Text>
        )}
      </Pressable>

      <Text style={styles.signupLabel}>
        Don't have an account?
      </Text>

      <Pressable
        disabled={loading}
        onPress={() => router.push('/signup')}
      >
        <Text style={styles.signupButton}>
          Create Account
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FB',
    paddingHorizontal: 25,
    justifyContent: 'center',
  },

  appName: {
    fontSize: 34,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#E74786',
  },

  tagline: {
    fontSize: 14,
    textAlign: 'center',
    color: '#88808A',
    marginTop: 8,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#29232E',
    marginTop: 45,
    marginBottom: 5,
  },

  input: {
    borderWidth: 1,
    borderColor: '#E8DCE3',
    borderRadius: 12,
    padding: 16,
    marginTop: 18,
    backgroundColor: '#FFFFFF',
    fontSize: 15,
  },

  loginButton: {
    backgroundColor: '#E74786',
    padding: 16,
    borderRadius: 12,
    marginTop: 25,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },

  disabledButton: {
    opacity: 0.6,
  },

  loginButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  signupLabel: {
    textAlign: 'center',
    marginTop: 25,
    color: '#88808A',
  },

  signupButton: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E74786',
  },
});