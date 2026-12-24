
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

// Change this URL if your backend uses a different address.
const API_URL = "http://localhost:5000";

const years = [
  {
    label: "1st Year",
    subtitle: "Build your foundation",
    icon: "leaf-outline",
  },
  {
    label: "2nd Year",
    subtitle: "Strengthen your skills",
    icon: "book-outline",
  },
  {
    label: "3rd Year",
    subtitle: "Explore your specialization",
    icon: "laptop-outline",
  },
  {
    label: "4th Year",
    subtitle: "Prepare for your career",
    icon: "rocket-outline",
  },
];

export default function Year() {
  const { userId } = useLocalSearchParams();

  const [selectedYear, setSelectedYear] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!selectedYear) {
      Alert.alert(
        "Select Year",
        "Please select your academic year."
      );
      return;
    }

    const currentUserId = Array.isArray(userId)
      ? userId[0]
      : userId;

    if (!currentUserId) {
      Alert.alert(
        "Login Required",
        "Your user ID is missing. Please log in again."
      );

      console.log("Current userId:", userId);
      return;
    }

    try {
      setLoading(true);

      console.log("Saving academic year:", selectedYear);
      console.log("User ID:", currentUserId);

      const response = await fetch(`${API_URL}/profile/year`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: Number(currentUserId),
          year: selectedYear,
        }),
      });

      const data = await response.json();

      console.log("Save year response status:", response.status);
      console.log("Save year response:", data);

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save your academic year."
        );
      }

      console.log("Academic year saved successfully.");

      // Navigate to home only after the database update succeeds.
      router.replace({
        pathname: "/home",
        params: {
          userId: String(currentUserId),
          year: selectedYear,
        },
      });
    } catch (error) {
      console.error("Error saving academic year:", error);

      Alert.alert(
        "Unable to Continue",
        error instanceof Error
          ? error.message
          : "Could not save your academic year. Please try again."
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
          activeOpacity={0.8}
          disabled={loading}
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
          <View style={styles.progressInactive} />
          <View style={styles.progressInactive} />
        </View>

        <Text style={styles.stepText}>STEP 1 OF 3</Text>

        {/* Heading */}
        <Text style={styles.title}>
          Choose your{"\n"}
          <Text style={styles.titleHighlight}>
            academic year.
          </Text>
        </Text>

        <Text style={styles.subtitle}>
          Tell us where you are in your engineering journey so we
          can personalize your learning experience.
        </Text>

        {/* Year Options */}
        {years.map((item) => {
          const isSelected = selectedYear === item.label;

          return (
            <TouchableOpacity
              key={item.label}
              activeOpacity={0.8}
              disabled={loading}
              onPress={() => setSelectedYear(item.label)}
              style={[
                styles.yearCard,
                isSelected && styles.yearCardSelected,
              ]}
            >
              {/* Year Icon */}
              <View
                style={[
                  styles.yearIcon,
                  isSelected && styles.yearIconSelected,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={25}
                  color={isSelected ? "#FFFFFF" : "#E74786"}
                />
              </View>

              {/* Year Information */}
              <View style={styles.yearInfo}>
                <Text style={styles.yearTitle}>
                  {item.label}
                </Text>

                <Text style={styles.yearSubtitle}>
                  {item.subtitle}
                </Text>
              </View>

              {/* Radio Button */}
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
            (!selectedYear || loading) && styles.buttonDisabled,
          ]}
          onPress={handleContinue}
          activeOpacity={0.85}
          disabled={!selectedYear || loading}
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
                Continue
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
    fontSize: 35,
    lineHeight: 44,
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
    marginBottom: 28,
  },

  yearCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#F0E8EE",
    borderRadius: 19,
    padding: 15,
    marginBottom: 14,
  },

  yearCardSelected: {
    borderColor: "#E74786",
    backgroundColor: "#FFF0F5",
  },

  yearIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: "#FFE6EF",
    alignItems: "center",
    justifyContent: "center",
  },

  yearIconSelected: {
    backgroundColor: "#E74786",
  },

  yearInfo: {
    flex: 1,
    marginLeft: 13,
  },

  yearTitle: {
    color: "#29232E",
    fontSize: 16,
    fontWeight: "800",
  },

  yearSubtitle: {
    color: "#89818D",
    fontSize: 12,
    marginTop: 5,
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
    marginTop: 18,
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

