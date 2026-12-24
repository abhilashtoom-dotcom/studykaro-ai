import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Platform,
  FlatList,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";

import { useLocalSearchParams, router } from "expo-router";

// Backend URL
const API_URL = "http://localhost:5000";

export default function PDFViewer() {
  const params = useLocalSearchParams();

  const semester = Array.isArray(params.semester)
    ? params.semester[0]
    : params.semester;

  const userId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId;

  // States
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Selected PDF
  const [selectedPdf, setSelectedPdf] = useState(null);

  // Fetch all PDFs from semester folder
  const fetchPapers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/semester-papers/${encodeURIComponent(semester)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch papers");
      }

      setPapers(data.papers || []);

    } catch (err) {
      console.log("FETCH PAPERS ERROR:", err);

      setError(
        err.message || "Unable to load question papers"
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (semester) {
      fetchPapers();
    } else {
      setError("Semester was not provided.");
      setLoading(false);
    }
  }, [semester]);

  // Navigate home
  const goHome = () => {
    if (userId) {
      router.replace({
        pathname: "/home",
        params: {
          userId: String(userId),
        },
      });
    } else {
      router.replace("/home");
    }
  };

  // Open selected PDF
  const openPDF = (paper) => {
    const url = `${API_URL}${paper.fileUrl}`;

    setSelectedPdf({
      name: paper.name,
      url,
    });
  };

  // Back to PDF list
  const backToList = () => {
    setSelectedPdf(null);
  };

  // PDF viewer screen
  if (selectedPdf) {
    return (
      <View style={styles.container}>

        <View style={styles.header}>

          <Pressable onPress={backToList}>
            <Ionicons
              name="arrow-back"
              size={25}
              color="#E91E63"
            />
          </Pressable>

          <Text style={styles.title} numberOfLines={1}>
            {selectedPdf.name}
          </Text>

        </View>

        {Platform.OS === "web" ? (
          <iframe
            title={selectedPdf.name}
            src={selectedPdf.url}
            style={{
              width: "100%",
              height: "100%",
              flex: 1,
              border: "none",
            }}
          />
        ) : (
          <WebView
            source={{ uri: selectedPdf.url }}
            style={{ flex: 1 }}
            startInLoadingState
            renderLoading={() => (
              <ActivityIndicator
                size="large"
                color="#E91E63"
              />
            )}
          />
        )}

      </View>
    );
  }

  // Main PDF list screen
  return (
    <View style={styles.container}>

      {/* Header */}

      <View style={styles.header}>

        <Pressable onPress={goHome}>
          <Ionicons
            name="arrow-back"
            size={25}
            color="#E91E63"
          />
        </Pressable>

        <View style={{ flex: 1 }}>

          <Text style={styles.title}>
            {semester} Question Papers
          </Text>

          <Text style={styles.subtitle}>
            All available study materials
          </Text>

        </View>

        <Ionicons
          name="documents-outline"
          size={27}
          color="#E91E63"
        />

      </View>

      {/* Loading */}

      {loading ? (

        <View style={styles.center}>

          <ActivityIndicator
            size="large"
            color="#E91E63"
          />

          <Text style={styles.message}>
            Fetching your PDFs...
          </Text>

        </View>

      ) : error ? (

        /* Error */

        <View style={styles.center}>

          <Ionicons
            name="alert-circle-outline"
            size={55}
            color="#E91E63"
          />

          <Text style={styles.errorTitle}>
            Unable to load papers
          </Text>

          <Text style={styles.error}>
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

      ) : papers.length === 0 ? (

        /* Empty state */

        <View style={styles.center}>

          <Ionicons
            name="folder-open-outline"
            size={60}
            color="#E91E63"
          />

          <Text style={styles.errorTitle}>
            No PDFs Available
          </Text>

          <Text style={styles.message}>
            No PDF files were found in this semester.
          </Text>

        </View>

      ) : (

        /* PDF List */

        <FlatList
          data={papers}
          keyExtractor={(item, index) =>
            `${item.fileName}-${index}`
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}

          ListHeaderComponent={() => (

            <View style={styles.countCard}>

              <View style={styles.countIcon}>
                <Ionicons
                  name="documents"
                  size={25}
                  color="#E91E63"
                />
              </View>

              <View>

                <Text style={styles.countNumber}>
                  {papers.length} Documents
                </Text>

                <Text style={styles.countSubtitle}>
                  Available for {semester}
                </Text>

              </View>

            </View>

          )}

          renderItem={({ item, index }) => (

            <Pressable
              onPress={() => openPDF(item)}
              style={({ pressed }) => [
                styles.paperCard,
                pressed && styles.pressed,
              ]}
            >

              <View style={styles.pdfIcon}>

                <Ionicons
                  name="document-text"
                  size={27}
                  color="#E91E63"
                />

              </View>

              <View style={styles.paperInfo}>

                <Text
                  style={styles.paperName}
                  numberOfLines={2}
                >
                  {item.name}
                </Text>

                <Text style={styles.paperType}>
                  PDF Document
                </Text>

              </View>

              <Ionicons
                name="chevron-forward"
                size={23}
                color="#E91E63"
              />

            </Pressable>

          )}

        />

      )}

    </View>
  );
}


// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#FFF9FB",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: "#FFE4EC",
    borderBottomWidth: 1,
    borderBottomColor: "#F8D3DF",
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#29232A",
    flexShrink: 1,
  },

  subtitle: {
    fontSize: 12,
    color: "#817680",
    marginTop: 4,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  message: {
    marginTop: 12,
    fontSize: 14,
    color: "#817680",
    textAlign: "center",
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#29232A",
    marginTop: 15,
  },

  error: {
    color: "#D62828",
    textAlign: "center",
    marginTop: 10,
  },

  retryButton: {
    marginTop: 22,
    paddingHorizontal: 30,
    paddingVertical: 13,
    backgroundColor: "#E91E63",
    borderRadius: 12,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },

  listContent: {
    padding: 17,
    paddingBottom: 30,
  },

  countCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFE4EC",
    padding: 18,
    borderRadius: 17,
    marginBottom: 18,
    gap: 13,
  },

  countIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  countNumber: {
    fontSize: 18,
    fontWeight: "800",
    color: "#29232A",
  },

  countSubtitle: {
    fontSize: 12,
    color: "#817680",
    marginTop: 3,
  },

  paperCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 16,
    marginBottom: 12,

    borderWidth: 1,
    borderColor: "#F4DFE7",

    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  pdfIcon: {
    width: 48,
    height: 48,
    backgroundColor: "#FFEAF1",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  paperInfo: {
    flex: 1,
    marginHorizontal: 13,
  },

  paperName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#29232A",
  },

  paperType: {
    fontSize: 11,
    color: "#A09AA0",
    marginTop: 5,
  },

  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },

});