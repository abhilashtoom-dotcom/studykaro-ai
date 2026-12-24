
import React, { useCallback, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import {
  router,
  useLocalSearchParams,
  useFocusEffect,
} from "expo-router";

// Use localhost for web on your computer.
// For a physical Android phone, use your computer's LAN IP.
const API_URL = "http://localhost:5000";

export default function Fav() {
  const params = useLocalSearchParams();

  const userId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId;

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingSemester, setRemovingSemester] = useState(null);

  // Load favorites from MySQL
  const loadFavorites = useCallback(async (isRefresh = false) => {
    if (!userId) {
      setFavorites([]);
      setLoading(false);

      if (isRefresh) setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(
        `${API_URL}/favorites/${encodeURIComponent(userId)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Could not load favorites"
        );
      }

      setFavorites(
        Array.isArray(result.favorites)
          ? result.favorites
          : []
      );
    } catch (error) {
      console.error("LOAD FAVORITES ERROR:", error);

      Alert.alert(
        "Unable to load favorites",
        "Check that your backend is running and the API address is correct."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  // Reload whenever this screen becomes active
  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  // Remove a favorite from MySQL
  const removeFavorite = async (semester) => {
    if (!userId || removingSemester) return;

    setRemovingSemester(semester);

    try {
      const response = await fetch(
        `${API_URL}/favorites/${encodeURIComponent(
          userId
        )}/${encodeURIComponent(semester)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Could not remove favorite"
        );
      }

      setFavorites((previous) =>
        previous.filter(
          (item) => item.semester !== semester
        )
      );
    } catch (error) {
      console.error("REMOVE FAVORITE ERROR:", error);

      Alert.alert(
        "Error",
        error.message || "Could not remove favorite."
      );
    } finally {
      setRemovingSemester(null);
    }
  };

  // Open the selected question paper
  const openPaper = (semester) => {
    router.push({
      pathname: "/pdf-viewer",
      params: {
        semester,
        userId: String(userId),
      },
    });
  };

  // Open Profile
  const openProfile = () => {
    if (!userId) {
      router.replace("/login");
      return;
    }

    router.push({
      pathname: "/profile",
      params: {
        userId: String(userId),
      },
    });
  };

  // Navigate while preserving user ID
  const navigateTo = (screen) => {
    router.push({
      pathname: screen,
      params: userId
        ? { userId: String(userId) }
        : {},
    });
  };

  const renderFavorite = ({ item }) => (
    <View style={styles.favoriteCard}>
      <TouchableOpacity
        style={styles.paperButton}
        onPress={() => openPaper(item.semester)}
        activeOpacity={0.8}
      >
        <View style={styles.subjectIcon}>
          <Ionicons
            name="document-text-outline"
            size={25}
            color="#E74786"
          />
        </View>

        <View style={styles.subjectDetails}>
          <Text style={styles.subjectName}>
            {item.title || `Semester ${item.semester}`}
          </Text>

          <Text style={styles.subjectDescription}>
            Semester {item.semester}
          </Text>

          <Text style={styles.openLabel}>
            Tap to open paper
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#B7AAB2"
        />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => removeFavorite(item.semester)}
        style={styles.removeButton}
        disabled={removingSemester === item.semester}
        accessibilityLabel={`Remove semester ${item.semester} from favorites`}
      >
        {removingSemester === item.semester ? (
          <ActivityIndicator
            size="small"
            color="#E74786"
          />
        ) : (
          <Ionicons
            name="heart"
            size={23}
            color="#E74786"
          />
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>
            My Favorites
          </Text>

          <Text style={styles.subtitle}>
            Your saved papers in one place
          </Text>
        </View>

        <TouchableOpacity
          style={styles.profileButton}
          onPress={openProfile}
          activeOpacity={0.8}
        >
          <Ionicons
            name="person-circle-outline"
            size={32}
            color="#E74786"
          />
        </TouchableOpacity>
      </View>

      {/* Favorites count */}
      <View style={styles.countCard}>
        <View style={styles.countIcon}>
          <Ionicons
            name="heart"
            size={24}
            color="#E74786"
          />
        </View>

        <View>
          <Text style={styles.countNumber}>
            {favorites.length}
          </Text>

          <Text style={styles.countLabel}>
            Saved Papers
          </Text>
        </View>
      </View>

      {/* List heading */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Your collection
        </Text>

        <TouchableOpacity
          onPress={() => loadFavorites(true)}
          style={styles.refreshButton}
        >
          <Ionicons
            name="refresh-outline"
            size={19}
            color="#E74786"
          />

          <Text style={styles.refreshText}>
            Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {/* Favorites list */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#E74786"
          />

          <Text style={styles.loadingText}>
            Loading your favorites...
          </Text>
        </View>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) =>
            String(item.favorite_id || item.semester)
          }
          renderItem={renderFavorite}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFavorites(true)}
              tintColor="#E74786"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="heart-outline"
                  size={48}
                  color="#E74786"
                />
              </View>

              <Text style={styles.emptyTitle}>
                No favorites yet
              </Text>

              <Text style={styles.emptyDescription}>
                Open Search and tap the heart on a paper
                to save it here.
              </Text>

              <TouchableOpacity
                style={styles.searchButton}
                onPress={() => navigateTo("/search")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="search-outline"
                  size={19}
                  color="#FFFFFF"
                />

                <Text style={styles.searchButtonText}>
                  Explore Papers
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigateTo("/home")}
        >
          <Ionicons
            name="home-outline"
            size={23}
            color="#999999"
          />

          <Text style={styles.navLabel}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigateTo("/search")}
        >
          <Ionicons
            name="search-outline"
            size={23}
            color="#999999"
          />

          <Text style={styles.navLabel}>
            Search
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={openProfile}
        >
          <Ionicons
            name="person-outline"
            size={23}
            color="#999999"
          />

          <Text style={styles.navLabel}>
            Profile
          </Text>
        </TouchableOpacity>

        <View style={styles.navItem}>
          <Ionicons
            name="heart"
            size={23}
            color="#E74786"
          />

          <Text style={styles.activeNavLabel}>
            Favorites
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8FB",
    paddingHorizontal: 20,
    paddingTop: 25,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: "#29232E",
  },

  subtitle: {
    fontSize: 13,
    color: "#89818B",
    marginTop: 5,
  },

  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F3E6ED",
  },

  countCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#F3E6ED",
    marginBottom: 20,
  },

  countIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: "#FFF0F5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },

  countNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: "#29232E",
  },

  countLabel: {
    fontSize: 13,
    color: "#89818B",
    marginTop: 3,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#29232E",
  },

  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    padding: 6,
  },

  refreshText: {
    color: "#E74786",
    fontSize: 12,
    fontWeight: "700",
  },

  listContent: {
    paddingBottom: 110,
    flexGrow: 1,
  },

  favoriteCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 12,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#F3E6ED",
  },

  paperButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  subjectIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#FFF0F5",
    alignItems: "center",
    justifyContent: "center",
  },

  subjectDetails: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  subjectName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#29232E",
  },

  subjectDescription: {
    fontSize: 12,
    color: "#89818B",
    marginTop: 5,
  },

  openLabel: {
    fontSize: 11,
    color: "#E74786",
    marginTop: 5,
  },

  removeButton: {
    padding: 10,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 100,
  },

  loadingText: {
    color: "#89818B",
    marginTop: 12,
    fontSize: 13,
  },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 100,
  },

  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 30,
    backgroundColor: "#FFE6EF",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#29232E",
    marginTop: 20,
  },

  emptyDescription: {
    fontSize: 14,
    color: "#89818B",
    marginTop: 8,
    textAlign: "center",
    lineHeight: 21,
  },

  searchButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E74786",
    borderRadius: 13,
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 8,
  },

  searchButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F3E6ED",
    paddingTop: 13,
    paddingBottom: 20,
  },

  navItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 5,
  },

  navLabel: {
    fontSize: 11,
    color: "#999999",
  },

  activeNavLabel: {
    fontSize: 11,
    color: "#E74786",
    fontWeight: "700",
  },
});

