import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

// Backend URL
// For Expo Web running on the same computer:
const API_URL = "http://localhost:5000";

export default function Profile() {
  const params = useLocalSearchParams();

  // Receive user ID from the previous screen
  const userId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId;

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Fetch profile from MySQL through the backend
  const fetchProfile = useCallback(async () => {
    if (!userId) {
      setUser(null);
      setErrorMessage(
        "User ID is missing. Please log in again."
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(String(userId))}`
      );

      const responseText = await response.text();

      console.log("Profile status:", response.status);
      console.log("Profile response:", responseText);

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Invalid response from the backend. Check your server."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load profile."
        );
      }

      // Support either { user: {...} } or a direct user object
      const profileData = data.user || data;

      if (!profileData || !profileData.id) {
        throw new Error(
          "User information was not returned correctly."
        );
      }

      setUser(profileData);
    } catch (error) {
      console.error("Profile fetch error:", error);

      setUser(null);
      setErrorMessage(
        error.message || "Could not connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Logout
  const logout = () => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Are you sure you want to logout?"
      );

      if (confirmed) {
        router.replace("/login");
      }

      return;
    }

    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: () => router.replace("/login"),
        },
      ]
    );
  };

  // Loading screen
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E74786" />

        <Text style={styles.loadingText}>
          Loading profile...
        </Text>
      </View>
    );
  }

  // Error screen
  if (!user) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="person-circle-outline"
          size={80}
          color="#B8B8B8"
        />

        <Text style={styles.errorTitle}>
          Profile unavailable
        </Text>

        <Text style={styles.errorText}>
          {errorMessage || "Profile information is unavailable."}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={fetchProfile}
          activeOpacity={0.8}
        >
          <Text style={styles.retryText}>
            Try Again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.replace("/login")}
          activeOpacity={0.8}
        >
          <Text style={styles.loginButtonText}>
            Back to Login
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Academic details
  const academicDetails = [user.year, user.branch]
    .filter(Boolean)
    .join(" • ");

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color="#29232E"
          />
        </TouchableOpacity>

        <Text style={styles.heading}>
          My Profile
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      {/* Profile Card */}
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Ionicons
            name="person"
            size={55}
            color="#E74786"
          />
        </View>

        <Text style={styles.name}>
          {user.name || "Student"}
        </Text>

        <Text style={styles.email}>
          {user.email || "No email available"}
        </Text>

        <View style={styles.academicBadge}>
          <Ionicons
            name="school-outline"
            size={18}
            color="#E74786"
          />

          <Text style={styles.academicText}>
            {academicDetails || "Academic details not selected"}
          </Text>
        </View>
      </View>

      {/* Account Information */}
      <Text style={styles.sectionHeading}>
        Account Information
      </Text>

      <View style={styles.card}>
        {/* Name */}
        <View style={styles.row}>
          <View style={styles.iconBox}>
            <Ionicons
              name="person-outline"
              size={22}
              color="#E74786"
            />
          </View>

          <View style={styles.rowContent}>
            <Text style={styles.label}>
              Full Name
            </Text>

            <Text style={styles.value}>
              {user.name || "Not available"}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Email */}
        <View style={styles.row}>
          <View style={styles.iconBox}>
            <Ionicons
              name="mail-outline"
              size={22}
              color="#E74786"
            />
          </View>

          <View style={styles.rowContent}>
            <Text style={styles.label}>
              Email Address
            </Text>

            <Text style={styles.value}>
              {user.email || "Not available"}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Academic Year */}
        <View style={styles.row}>
          <View style={styles.iconBox}>
            <Ionicons
              name="book-outline"
              size={22}
              color="#E74786"
            />
          </View>

          <View style={styles.rowContent}>
            <Text style={styles.label}>
              Academic Year
            </Text>

            <Text style={styles.value}>
              {user.year || "Not selected"}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Branch */}
        <View style={styles.row}>
          <View style={styles.iconBox}>
            <Ionicons
              name="laptop-outline"
              size={22}
              color="#E74786"
            />
          </View>

          <View style={styles.rowContent}>
            <Text style={styles.label}>
              Engineering Branch
            </Text>

            <Text style={styles.value}>
              {user.branch || "Not selected"}
            </Text>
          </View>
        </View>
      </View>

      {/* Preferences */}
      <Text style={styles.sectionHeading}>
        Preferences
      </Text>

      <TouchableOpacity
        style={styles.option}
        onPress={() => {
          if (Platform.OS === "web") {
            window.alert("Settings will be available soon.");
          } else {
            Alert.alert(
              "Settings",
              "Settings will be available soon."
            );
          }
        }}
        activeOpacity={0.8}
      >
        <Ionicons
          name="settings-outline"
          size={23}
          color="#333333"
        />

        <Text style={styles.optionText}>
          Settings
        </Text>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#999999"
        />
      </TouchableOpacity>

      {/* Refresh Profile */}
      <TouchableOpacity
        style={styles.option}
        onPress={fetchProfile}
        activeOpacity={0.8}
      >
        <Ionicons
          name="refresh-outline"
          size={23}
          color="#333333"
        />

        <Text style={styles.optionText}>
          Refresh Profile
        </Text>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#999999"
        />
      </TouchableOpacity>

      {/* Logout */}
      <TouchableOpacity
        style={styles.option}
        onPress={logout}
        activeOpacity={0.8}
      >
        <Ionicons
          name="log-out-outline"
          size={23}
          color="#E53935"
        />

        <Text style={styles.logoutText}>
          Logout
        </Text>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#999999"
        />
      </TouchableOpacity>

      {/* Footer */}
      <Text style={styles.footer}>
        StudyKaro • Your learning journey
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8FB",
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFF8FB",
    padding: 25,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F0E8EE",
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: "#24202A",
  },

  headerSpacer: {
    width: 44,
  },

  profileHeader: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 25,
    borderWidth: 1,
    borderColor: "#F3E6ED",
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FFE6EF",
    alignItems: "center",
    justifyContent: "center",
  },

  name: {
    fontSize: 24,
    fontWeight: "800",
    color: "#24202A",
    marginTop: 15,
  },

  email: {
    fontSize: 14,
    color: "#85808A",
    marginTop: 6,
    textAlign: "center",
  },

  academicBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF0F5",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 18,
    flexWrap: "wrap",
    justifyContent: "center",
  },

  academicText: {
    color: "#D93675",
    fontSize: 13,
    fontWeight: "700",
  },

  sectionHeading: {
    fontSize: 18,
    fontWeight: "800",
    color: "#24202A",
    marginTop: 28,
    marginBottom: 14,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#F3E6ED",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 17,
  },

  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FFF0F5",
    alignItems: "center",
    justifyContent: "center",
  },

  rowContent: {
    flex: 1,
    marginLeft: 14,
  },

  label: {
    fontSize: 12,
    color: "#8B8490",
  },

  value: {
    fontSize: 15,
    fontWeight: "700",
    color: "#29232E",
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: "#F2EDF0",
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3E6ED",
  },

  optionText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 15,
    color: "#29232E",
    fontWeight: "600",
  },

  logoutText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 15,
    color: "#E53935",
    fontWeight: "700",
  },

  loadingText: {
    marginTop: 12,
    color: "#777777",
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#29232E",
    marginTop: 15,
  },

  errorText: {
    fontSize: 14,
    color: "#777777",
    marginTop: 10,
    textAlign: "center",
    lineHeight: 21,
  },

  retryButton: {
    marginTop: 22,
    backgroundColor: "#E74786",
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },

  loginButton: {
    marginTop: 12,
    paddingHorizontal: 25,
    paddingVertical: 12,
  },

  loginButtonText: {
    color: "#E74786",
    fontWeight: "700",
  },

  footer: {
    textAlign: "center",
    color: "#A096A1",
    fontSize: 12,
    marginTop: 20,
  },
});