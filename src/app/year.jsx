import React, { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

// Backend URL
const API_URL = "http://localhost:5000";

const branches = [
  {
    label: "CSE",
    title: "Computer Science",
    subtitle: "Software development and computing",
    icon: "code-slash-outline",
  },
  {
    label: "CSM",
    title: "Computer Science & AI",
    subtitle: "Artificial intelligence and machine learning",
    icon: "hardware-chip-outline",
  },
  {
    label: "ECE",
    title: "Electronics & Communication",
    subtitle: "Electronics and communication systems",
    icon: "radio-outline",
  },
  {
    label: "EEE",
    title: "Electrical & Electronics",
    subtitle: "Electrical systems and power",
    icon: "flash-outline",
  },
  {
    label: "IT",
    title: "Information Technology",
    subtitle: "Information systems and technology",
    icon: "desktop-outline",
  },
  {
    label: "MECH",
    title: "Mechanical Engineering",
    subtitle: "Machines and mechanical systems",
    icon: "settings-outline",
  },
  {
    label: "CIVIL",
    title: "Civil Engineering",
    subtitle: "Construction and infrastructure",
    icon: "business-outline",
  },
];

export default function Branch() {
  const params = useLocalSearchParams();

  const year = Array.isArray(params.year)
    ? params.year[0]
    : params.year;

  const userId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId;

  const [selectedBranch, setSelectedBranch] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!year) {
      Alert.alert(
        "Missing Academic Year",
        "Please go back and select your academic year."
      );
      return;
    }

    if (!userId || !Number.isInteger(Number(userId))) {
      Alert.alert(
        "Login Required",
        "Your user ID is missing. Please log in again."
      );
      return;
    }

    if (!selectedBranch) {
      Alert.alert(
        "Select Branch",
        "Please select your engineering branch."
      );
      return;
    }

    try {
      setLoading(true);

      console.log("Saving academic details...");
      console.log("User ID:", userId);
      console.log("Year:", year);
      console.log("Branch:", selectedBranch);

      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(userId)}/academic-details`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            year,
            branch: selectedBranch,
          }),
        }
      );

      // Read the response as text first to diagnose HTML responses.
      const responseText = await response.text();

      console.log("HTTP status:", response.status);
      console.log("Server response:", responseText);

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `The backend returned HTML or invalid JSON (HTTP ${response.status}). Check that the server is running on port 5000 and that the API route exists.`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save academic details."
        );
      }

      console.log("Academic details saved successfully.");

      // Navigate to Home only after MySQL confirms the update.
      router.replace({
        pathname: "/home",
        params: {
          userId: String(userId),
          year: String(year),
          branch: selectedBranch,
        },
      });
    } catch (error) {
      console.error("Error saving academic details:", error);

      Alert.alert(
        "Unable to Continue",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFF8FB"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Ionicons
            name="arrow-back"
            size={23}
            color="#24202A"
          />
        </TouchableOpacity>

        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressActive} />
          <View style={styles.progressActive} />
          <View style={styles.progressInactive} />
        </View>

        <Text style={styles.stepText}>STEP 2 OF 3</Text>

        {/* Heading */}
        <Text style={styles.title}>
          Choose your{"\n"}
          <Text style={styles.titleHighlight}>
            engineering branch.
          </Text>
        </Text>

        <Text style={styles.subtitle}>
          Select your branch to personalize your notes,
          previous question papers, and study materials.
        </Text>

        {/* Selected Year */}
        <View style={styles.yearBadge}>
          <Ionicons
            name="school-outline"
            size={19}
            color="#E74786"
          />

          <Text style={styles.yearBadgeText}>
            Academic Year: {year || "Not selected"}
          </Text>
        </View>

        {/* Branch Options */}
        {branches.map((item) => {
          const isSelected = selectedBranch === item.label;

          return (
            <TouchableOpacity
              key={item.label}
              activeOpacity={0.8}
              disabled={loading}
              onPress={() => setSelectedBranch(item.label)}
              style={[
                styles.branchCard,
                isSelected && styles.branchCardSelected,
              ]}
            >
              <View
                style={[
                  styles.branchIcon,
                  isSelected && styles.branchIconSelected,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={24}
                  color={isSelected ? "#FFFFFF" : "#E74786"}
                />
              </View>

              <View style={styles.branchInfo}>
                <Text style={styles.branchTitle}>
                  {item.label}
                </Text>

                <Text style={styles.branchSubtitle}>
                  {item.title}
                </Text>

                <Text style={styles.branchDescription}>
                  {item.subtitle}
                </Text>
              </View>

              <View
                style={[
                  styles.radioOuter,
                  isSelected && styles.radioOuterSelected,
                ]}
              >
                {isSelected && (
                  <View style={styles.radioInner} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!selectedBranch || loading) &&
              styles.buttonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedBranch || loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />

              <Text style={styles.continueText}>
                Saving...
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.continueText}>
                Continue to Home
              </Text>

              <Ionicons
                name="arrow-forward"
                size={21}
                color="#FFFFFF"
              />
            </>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color="#8B8490"
          />

          <Text style={styles.footerText}>
            Your academic preferences are saved securely.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8FB",
  },

  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 48,
    paddingBottom: 35,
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

  progressContainer: {
    flexDirection: "row",
    gap: 7,
    marginTop: 27,
  },

  progressActive: {
    height: 5,
    flex: 1,
    borderRadius: 5,
    backgroundColor: "#E74786",
  },

  progressInactive: {
    height: 5,
    flex: 1,
    borderRadius: 5,
    backgroundColor: "#F0DDE6",
  },

  stepText: {
    marginTop: 23,
    color: "#E74786",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },

  title: {
    marginTop: 10,
    color: "#24202A",
    fontSize: 33,
    lineHeight: 43,
    fontWeight: "800",
  },

  titleHighlight: {
    color: "#E74786",
  },

  subtitle: {
    color: "#817985",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
    marginBottom: 22,
  },

  yearBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#FFF0F5",
    borderRadius: 13,
    padding: 13,
    marginBottom: 20,
  },

  yearBadgeText: {
    color: "#E74786",
    fontSize: 13,
    fontWeight: "700",
  },

  branchCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#F0E8EE",
    borderRadius: 19,
    padding: 13,
    marginBottom: 12,
  },

  branchCardSelected: {
    borderColor: "#E74786",
    backgroundColor: "#FFF0F5",
  },

  branchIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: "#FFE6EF",
    alignItems: "center",
    justifyContent: "center",
  },

  branchIconSelected: {
    backgroundColor: "#E74786",
  },

  branchInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 5,
  },

  branchTitle: {
    color: "#29232E",
    fontSize: 16,
    fontWeight: "800",
  },

  branchSubtitle: {
    color: "#5F5664",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },

  branchDescription: {
    color: "#89818D",
    fontSize: 10,
    marginTop: 4,
  },

  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.7,
    borderColor: "#D7CCD4",
    alignItems: "center",
    justifyContent: "center",
  },

  radioOuterSelected: {
    borderColor: "#E74786",
  },

  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#E74786",
  },

  continueButton: {
    minHeight: 57,
    backgroundColor: "#E74786",
    borderRadius: 17,
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    elevation: 3,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  continueText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 22,
  },

  footerText: {
    color: "#8B8490",
    fontSize: 11,
  },
});