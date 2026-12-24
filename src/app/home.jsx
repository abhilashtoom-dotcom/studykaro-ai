
import React from "react";

import {
  View,
  Text,
  Pressable,
  Alert,
  StyleSheet,
  ScrollView,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  useRouter,
  useLocalSearchParams,
} from "expo-router";

const semesters = [
  { id: "1-1", label: "I-1", color: "#FFC1D6" },
  { id: "1-2", label: "I-2", color: "#BDEBFF" },
  { id: "2-1", label: "II-1", color: "#C9F7D5" },
  { id: "2-2", label: "II-2", color: "#FFD6A5" },
  { id: "3-1", label: "III-1", color: "#B9A0E8" },
  { id: "3-2", label: "III-2", color: "#FFF0A8" },
  { id: "4-1", label: "IV-1", color: "#D7C5FF" },
  { id: "4-2", label: "IV-2", color: "#F5C2E7" },
];

export default function Home() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const userId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId;

  // Open Profile
  const openProfile = () => {
    if (!userId) {
      Alert.alert(
        "User ID Missing",
        "Please log in again to access your profile."
      );
      return;
    }

    router.push({
      pathname: "/profile",
      params: {
        userId: String(userId),
      },
    });
  };

  // Open a semester's question paper
  const openSemester = (semester) => {
    router.push({
      pathname: "/pdf-viewer",
      params: {
        semester,
        ...(userId ? { userId: String(userId) } : {}),
      },
    });
  };

  // Open Search
  const openSearch = () => {
    router.push({
      pathname: "/search",
      params: userId ? { userId: String(userId) } : {},
    });
  };

  // Open Favorites
  const openFav = () => {
    if (!userId) {
      Alert.alert(
        "User ID Missing",
        "Please log in again to access your favorites."
      );
      return;
    }

    router.push({
      pathname: "/fav",
      params: {
        userId: String(userId),
      },
    });
  };

  // Open StudyKaro AI
  const openAI = () => {
    router.push({
      pathname: "/ai",
      params: userId ? { userId: String(userId) } : {},
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons
              name="school"
              size={28}
              color="#E91E63"
            />
          </View>

          <Text style={styles.headerTitle}>STUDY KARO</Text>

          <Text style={styles.subtitle}>
            Your learning, one semester at a time.
          </Text>
        </View>

        {/* Question Papers */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Question Papers
            </Text>

            <Text style={styles.sectionSubtitle}>
              Choose your semester
            </Text>
          </View>

          <Ionicons
            name="documents-outline"
            size={25}
            color="#E91E63"
          />
        </View>

        {/* Semester Grid */}
        <View style={styles.grid}>
          {semesters.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => openSemester(item.id)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: item.color },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.cardIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={27}
                  color="#333333"
                />
              </View>

              <Text style={styles.cardTitle}>
                {item.label}
              </Text>

              <Text style={styles.cardSubtitle}>
                View papers
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {/* Search */}
        <Pressable
          onPress={openSearch}
          style={styles.navButton}
        >
          <Ionicons
            name="search-outline"
            size={26}
            color="#55505A"
          />

          <Text style={styles.navLabel}>Search</Text>
        </Pressable>

        {/* Favorites */}
        <Pressable
          onPress={openFav}
          style={styles.navButton}
        >
          <Ionicons
            name="heart-outline"
            size={26}
            color="#55505A"
          />

          <Text style={styles.navLabel}>Favorites</Text>
        </Pressable>

        {/* AI Tutor */}
        <Pressable
          onPress={openAI}
          style={styles.navButton}
        >
          <View style={styles.aiIcon}>
            <Ionicons
              name="sparkles"
              size={23}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.aiLabel}>AI Tutor</Text>
        </Pressable>

        {/* Profile */}
        <Pressable
          onPress={openProfile}
          style={styles.navButton}
        >
          <Ionicons
            name="person-circle-outline"
            size={28}
            color="#55505A"
          />

          <Text style={styles.navLabel}>Profile</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF9FB",
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  // Header
  header: {
    backgroundColor: "#FFDCE8",
    padding: 24,
    borderRadius: 22,
    alignItems: "center",
    marginBottom: 25,
  },

  headerIcon: {
    width: 48,
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  headerTitle: {
    fontSize: 29,
    fontWeight: "900",
    color: "#24202A",
  },

  subtitle: {
    marginTop: 7,
    fontSize: 13,
    color: "#5D5158",
    textAlign: "center",
  },

  // Section heading
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#29232A",
  },

  sectionSubtitle: {
    fontSize: 12,
    color: "#817680",
    marginTop: 4,
  },

  // Semester grid
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 14,
    paddingBottom: 20,
  },

  card: {
    width: "48%",
    minHeight: 140,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
  },

  cardIcon: {
    width: 45,
    height: 45,
    backgroundColor: "#FFFFFF80",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  cardTitle: {
    fontSize: 22,
    fontWeight: "900",
    marginTop: 9,
    color: "#24202A",
  },

  cardSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#51464D",
  },

  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },

  // Bottom navigation
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingTop: 11,
    paddingBottom: 9,
    borderTopWidth: 1,
    borderTopColor: "#F0DDE5",
    backgroundColor: "#FFF9FB",
    marginHorizontal: -18,
  },

  navButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  navLabel: {
    fontSize: 10,
    color: "#55505A",
  },

  aiIcon: {
    width: 39,
    height: 32,
    borderRadius: 12,
    backgroundColor: "#E91E63",
    alignItems: "center",
    justifyContent: "center",
  },

  aiLabel: {
    fontSize: 10,
    color: "#E91E63",
    fontWeight: "800",
  },
});

