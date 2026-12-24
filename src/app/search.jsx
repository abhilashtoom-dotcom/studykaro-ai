import React, {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  Alert,
  Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  useFocusEffect,
} from "expo-router";

// Backend URL
const API_URL = "http://localhost:5000";

// Available semesters
const semesters = [
  { id: "1-1", label: "I-1", title: "First Year First Semester" },
  { id: "1-2", label: "I-2", title: "First Year Second Semester" },
  { id: "2-1", label: "II-1", title: "Second Year First Semester" },
  { id: "2-2", label: "II-2", title: "Second Year Second Semester" },
  { id: "3-1", label: "III-1", title: "Third Year First Semester" },
  { id: "3-2", label: "III-2", title: "Third Year Second Semester" },
  { id: "4-1", label: "IV-1", title: "Fourth Year First Semester" },
  { id: "4-2", label: "IV-2", title: "Fourth Year Second Semester" },
];

export default function SearchScreen() {
  const [searchText, setSearchText] = useState("");

  const [papers, setPapers] = useState([]);
  const [favorites, setFavorites] = useState([]);

  const [loading, setLoading] = useState(true);
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  const [error, setError] = useState("");
  const [favoriteAction, setFavoriteAction] = useState(null);

  // ------------------------------------------------
  // 1. FETCH ALL PDF FILES
  // ------------------------------------------------

  const fetchPapers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/search-papers`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load papers"
        );
      }

      if (!Array.isArray(data.papers)) {
        throw new Error("Invalid PDF response from server");
      }

      setPapers(data.papers);

      console.log(
        "PDF files loaded:",
        data.papers.length
      );

    } catch (err) {
      console.error("Search papers error:", err);

      setError(
        "Unable to load PDFs. Check your backend connection."
      );

    } finally {
      setLoading(false);
    }
  }, []);

  // ------------------------------------------------
  // 2. FETCH FAVORITES
  // ------------------------------------------------

  const fetchFavorites = useCallback(async () => {
    try {
      setFavoritesLoading(true);

      // Replace 1 with the logged-in user's ID
      // if you are not already using the real user ID here.
      const userId = 1;

      const response = await fetch(
        `${API_URL}/favorites/${userId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load favorites"
        );
      }

      if (Array.isArray(data.favorites)) {
        setFavorites(
          data.favorites.map((item) => item.semester)
        );
      }

    } catch (err) {
      console.error("Fetch favorites error:", err);

    } finally {
      setFavoritesLoading(false);
    }
  }, []);

  // ------------------------------------------------
  // 3. LOAD DATA WHEN SCREEN OPENS
  // ------------------------------------------------

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [fetchFavorites])
  );

  // ------------------------------------------------
  // 4. SEARCH FILTER
  // ------------------------------------------------

  const query = searchText.trim().toLowerCase();

  const results = papers.filter((paper) => {
    return (
      paper.name?.toLowerCase().includes(query) ||
      paper.fileName?.toLowerCase().includes(query) ||
      paper.semester?.toLowerCase().includes(query)
    );
  });

  // ------------------------------------------------
  // 5. OPEN PDF
  // ------------------------------------------------

  async function openPaper(paper) {
    Keyboard.dismiss();

    try {
      const pdfUrl = `${API_URL}${paper.fileUrl}`;

      console.log("Opening PDF:", pdfUrl);

      await Linking.openURL(pdfUrl);

    } catch (error) {
      console.error("OPEN PDF ERROR:", error);

      Alert.alert(
        "Unable to open PDF",
        "Please check your connection and try again."
      );
    }
  }

  // ------------------------------------------------
  // 6. ADD / REMOVE FAVORITES
  // ------------------------------------------------

  async function toggleFavorite(semesterId) {
    try {
      setFavoriteAction(semesterId);

      // Replace 1 with the logged-in user's ID
      const userId = 1;

      const isFavorite = favorites.includes(semesterId);

      let response;

      if (isFavorite) {
        response = await fetch(
          `${API_URL}/favorites/${userId}/${semesterId}`,
          {
            method: "DELETE",
          }
        );
      } else {
        response = await fetch(
          `${API_URL}/favorites`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: JSON.stringify({
              user_id: userId,
              semester: semesterId,
            }),
          }
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Favorite update failed"
        );
      }

      if (isFavorite) {
        setFavorites((previous) =>
          previous.filter((item) => item !== semesterId)
        );
      } else {
        setFavorites((previous) => [
          ...previous,
          semesterId,
        ]);
      }

    } catch (error) {
      console.error("Favorite error:", error);

      Alert.alert(
        "Error",
        "Unable to update favorites. Please try again."
      );

    } finally {
      setFavoriteAction(null);
    }
  }

  // ------------------------------------------------
  // 7. RENDER EACH PDF
  // ------------------------------------------------

  function renderItem({ item }) {
    const isFavorite = favorites.includes(item.semester);

    const isUpdating =
      favoriteAction === item.semester;

    const semesterLabel =
      semesters.find(
        (semester) => semester.id === item.semester
      )?.label || item.semester;

    return (
      <View style={styles.resultCard}>

        {/* PDF DETAILS */}

        <Pressable
          style={({ pressed }) => [
            styles.paperButton,
            pressed && styles.pressed,
          ]}
          onPress={() => openPaper(item)}
        >

          <View style={styles.documentIcon}>
            <Ionicons
              name="document-text-outline"
              size={27}
              color="#E64980"
            />
          </View>

          <View style={styles.resultContent}>

            <Text
              style={styles.resultTitle}
              numberOfLines={2}
            >
              {item.name}
            </Text>

            <Text style={styles.resultSubtitle}>
              Semester {semesterLabel}
            </Text>

            <Text style={styles.availableText}>
              PDF document available
            </Text>

          </View>

        </Pressable>

        {/* FAVORITE BUTTON */}

        <Pressable
          style={styles.favoriteButton}
          onPress={() => toggleFavorite(item.semester)}
          disabled={
            isUpdating || favoritesLoading
          }
        >

          {isUpdating ? (
            <ActivityIndicator
              size="small"
              color="#E64980"
            />
          ) : (
            <Ionicons
              name={
                isFavorite
                  ? "heart"
                  : "heart-outline"
              }
              size={25}
              color="#E64980"
            />
          )}

        </Pressable>

      </View>
    );
  }

  // ------------------------------------------------
  // 8. MAIN UI
  // ------------------------------------------------

  return (
    <View style={styles.container}>

      {/* HEADER */}

      <View style={styles.header}>

        <Text style={styles.heading}>
          Search Papers
        </Text>

        <Text style={styles.subHeading}>
          Find your semester question papers and notes
        </Text>

      </View>

      {/* SEARCH INPUT */}

      <View style={styles.searchContainer}>

        <Ionicons
          name="search-outline"
          size={22}
          color="#999"
        />

        <TextInput
          style={styles.searchInput}
          placeholder="Search PDF, subject or semester..."
          placeholderTextColor="#999"
          value={searchText}
          onChangeText={setSearchText}
          autoCapitalize="none"
          returnKeyType="search"
        />

        {searchText.length > 0 && (
          <Pressable
            onPress={() => setSearchText("")}
          >
            <Ionicons
              name="close-circle"
              size={21}
              color="#999"
            />
          </Pressable>
        )}

      </View>

      {/* RESULTS COUNT */}

      <View style={styles.sectionHeader}>

        <Text style={styles.sectionTitle}>
          {searchText.trim()
            ? "Search Results"
            : "Available PDFs"}
        </Text>

        {!loading && (
          <Text style={styles.countText}>
            {results.length} files
          </Text>
        )}

      </View>

      {/* LOADING */}

      {loading ? (

        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color="#E64980"
          />

          <Text style={styles.messageText}>
            Loading question papers...
          </Text>
        </View>

      ) : error ? (

        /* ERROR */

        <View style={styles.centerContainer}>

          <Ionicons
            name="alert-circle-outline"
            size={45}
            color="#E64980"
          />

          <Text style={styles.errorText}>
            {error}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={fetchPapers}
          >
            <Text style={styles.retryText}>
              Try Again
            </Text>
          </Pressable>

        </View>

      ) : results.length === 0 ? (

        /* NO RESULTS */

        <View style={styles.centerContainer}>

          <Ionicons
            name="document-text-outline"
            size={55}
            color="#ccc"
          />

          <Text style={styles.emptyTitle}>
            No PDFs Found
          </Text>

          <Text style={styles.messageText}>
            Try searching DBMS, COA, DAA or Operating System.
          </Text>

        </View>

      ) : (

        /* PDF LIST */

        <FlatList
          data={results}
          renderItem={renderItem}
          keyExtractor={(item) =>
            `${item.semester}-${item.fileName}`
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
        />

      )}

    </View>
  );
}

// ------------------------------------------------
// 9. STYLES
// ------------------------------------------------

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#FFF7FA",
    paddingHorizontal: 18,
    paddingTop: 20,
  },

  header: {
    marginBottom: 22,
  },

  heading: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#222",
  },

  subHeading: {
    fontSize: 14,
    color: "#888",
    marginTop: 6,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 15,
    height: 53,
    borderWidth: 1,
    borderColor: "#F3D5E0",
    marginBottom: 23,

    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    marginLeft: 10,
    color: "#333",
    outlineStyle: "none",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },

  countText: {
    fontSize: 13,
    color: "#999",
  },

  listContent: {
    paddingBottom: 30,
  },

  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    marginBottom: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: "#F4E5EB",

    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },

  paperButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  pressed: {
    opacity: 0.65,
  },

  documentIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FFF0F5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  resultContent: {
    flex: 1,
  },

  resultTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },

  resultSubtitle: {
    fontSize: 12,
    color: "#E64980",
    marginTop: 5,
    fontWeight: "600",
  },

  availableText: {
    fontSize: 11,
    color: "#999",
    marginTop: 4,
  },

  favoriteButton: {
    width: 42,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 5,
  },

  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
  },

  messageText: {
    fontSize: 14,
    color: "#999",
    marginTop: 12,
    textAlign: "center",
    lineHeight: 21,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#444",
    marginTop: 15,
  },

  errorText: {
    fontSize: 14,
    color: "#E64980",
    textAlign: "center",
    marginTop: 12,
  },

  retryButton: {
    backgroundColor: "#E64980",
    paddingHorizontal: 25,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 18,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

});