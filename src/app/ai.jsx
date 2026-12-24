
import React, {
  useState,
  useRef,
  useEffect,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  Image,
} from "react-native";

import {
  requestRecordingPermissionsAsync,
  useAudioRecorder,
  RecordingPresets,
} from "expo-audio";

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";

const API_URL = "http://localhost:5000";

const COLORS = {
  background: "#FDF8FA",
  surface: "#FFFFFF",
  pink: "#E91E63",
  lightPink: "#FCE7EF",
  userBubble: "#FCE7EF",
  aiBubble: "#FFFFFF",
  text: "#25212A",
  secondary: "#817680",
  border: "#F0E4E9",
  danger: "#C62828",
};

const SUGGESTIONS = [
  "Explain DBMS simply",
  "Help me with Java",
  "Prepare me for exams",
  "Explain operating systems",
];

export default function AI() {
  const params = useLocalSearchParams();
  const userId = Number(params.userId) || 1;

  const audioRecorder = useAudioRecorder(
    RecordingPresets.HIGH_QUALITY
  );

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);

  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] =
    useState(null);

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [conversationToDelete, setConversationToDelete] =
    useState(null);

  const scrollViewRef = useRef(null);
  const historyRef = useRef([]);
  const currentConversationRef = useRef(null);

  // GET ERROR MESSAGE
  const getErrorMessage = async (response) => {
    try {
      const text = await response.text();

      if (!text) {
        return `Request failed (${response.status})`;
      }

      try {
        const data = JSON.parse(text);

        return (
          data.error ||
          data.message ||
          `Request failed (${response.status})`
        );
      } catch {
        return text;
      }
    } catch {
      return `Request failed (${response.status})`;
    }
  };

  // IMAGE PICKER
  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery access to select an image."
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          quality: 0.8,
        });

      if (!result.canceled) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Image picker error:", error);

      Alert.alert(
        "Image Error",
        "Could not select image."
      );
    }
  };

  // LOAD CONVERSATIONS
  const loadConversations = async () => {
    try {
      const response = await fetch(
        `${API_URL}/ai/conversations?userId=${userId}`
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (data.success) {
        setConversations(data.conversations || []);
      }
    } catch (error) {
      console.error("Load conversations error:", error);
    }
  };

  // CREATE NEW CONVERSATION
  const createConversation = async (title) => {
    try {
      const response = await fetch(
        `${API_URL}/ai/conversations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            title: title.slice(0, 50),
          }),
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(
          data.message || "Could not create conversation."
        );
      }

      const conversationId =
        data.conversationId || data.id;

      currentConversationRef.current = conversationId;
      setCurrentConversationId(conversationId);

      return conversationId;
    } catch (error) {
      console.error("Create conversation error:", error);
      throw error;
    }
  };

  // LOAD CONVERSATION MESSAGES
  const loadConversation = async (conversationId) => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/ai/conversations/${conversationId}/messages?userId=${userId}`
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(
          data.message || "Could not load conversation."
        );
      }

      const loadedMessages = data.messages || [];

      setMessages(
        loadedMessages.map((item, index) => ({
          id: item.id || `${Date.now()}-${index}`,
          text: item.content || item.message || "",
          imageUri: item.image_path ? `${API_URL}${item.image_path}` : null,
          role: item.role,
        }))
      );

      historyRef.current = loadedMessages.map((item) => ({
        role: item.role,
        content: item.content || item.message || "",
      }));

      currentConversationRef.current = conversationId;
      setCurrentConversationId(conversationId);
      setSelectedImage(null);
      setSidebarVisible(false);
    } catch (error) {
      console.error("Load conversation error:", error);

      Alert.alert(
        "Error",
        error.message || "Could not load conversation."
      );
    } finally {
      setLoading(false);
    }
  };

  // NEW CHAT
  const newChat = () => {
    setMessages([]);
    setMessage("");
    setSelectedImage(null);

    historyRef.current = [];
    currentConversationRef.current = null;

    setCurrentConversationId(null);
    setSidebarVisible(false);
  };

  // DELETE CONVERSATION
  const deleteConversation = async () => {
    if (!conversationToDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/ai/conversations/${conversationToDelete}?userId=${userId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(
          data.message || "Could not delete conversation."
        );
      }

      if (
        currentConversationRef.current ===
        conversationToDelete
      ) {
        newChat();
      }

      setShowDeleteModal(false);
      setConversationToDelete(null);

      await loadConversations();
    } catch (error) {
      console.error("Delete conversation error:", error);

      Alert.alert(
        "Delete Error",
        error.message || "Could not delete conversation."
      );
    }
  };

  // START RECORDING
  const startRecording = async () => {
    try {
      const permission =
        await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow microphone access to use voice input."
        );
        return;
      }

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      setIsRecording(true);

      console.log("Recording started successfully");
    } catch (error) {
      console.error("Start recording error:", error);

      setIsRecording(false);

      Alert.alert(
        "Recording Error",
        error.message || "Could not start recording."
      );
    }
  };

  // STOP RECORDING AND TRANSCRIBE
  const stopRecording = async () => {
    try {
      console.log("Stopping recording...");

      await audioRecorder.stop();
      setIsRecording(false);

      const audioUri = audioRecorder.uri;

      if (!audioUri) {
        throw new Error("No audio was recorded.");
      }

      console.log("Audio URI:", audioUri);

      if (Platform.OS !== "web") {
        Alert.alert(
          "Coming Soon",
          "Native audio transcription will be connected next."
        );
        return;
      }

      const audioResponse = await fetch(audioUri);
      const audioBlob = await audioResponse.blob();

      if (!audioBlob.size) {
        throw new Error("Recorded audio is empty.");
      }

      const formData = new FormData();

      formData.append(
        "audio",
        audioBlob,
        "recording.webm"
      );

      const uploadResponse = await fetch(
        `${API_URL}/ai/upload-audio`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadResult = await uploadResponse.json();

      if (!uploadResponse.ok || !uploadResult.success) {
        throw new Error(
          uploadResult.message || "Audio upload failed."
        );
      }

      const transcriptionResponse = await fetch(
        `${API_URL}/ai/transcribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            filename: uploadResult.filename,
          }),
        }
      );

      const transcriptionResult =
        await transcriptionResponse.json();

      if (
        !transcriptionResponse.ok ||
        !transcriptionResult.success ||
        !transcriptionResult.transcript
      ) {
        throw new Error(
          transcriptionResult.message ||
          "Speech transcription failed."
        );
      }

      const transcript =
        transcriptionResult.transcript.trim();

      if (!transcript) {
        throw new Error("No speech was recognized.");
      }

      await sendMessage(transcript);
    } catch (error) {
      console.error("Audio processing error:", error);

      Alert.alert(
        "Audio Error",
        error.message || "Could not process recording."
      );
    } finally {
      setIsRecording(false);
    }
  };

  // MICROPHONE BUTTON
  const handleMicPress = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  // SEND TEXT, IMAGE, OR TEXT + IMAGE TO STUDYKARO AI
  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? message).trim();
    const imageToSend = selectedImage;

    if ((!text && !imageToSend) || loading) return;

    const promptText = text || "Please analyze this image and explain what you see.";

    setMessage("");
    setSelectedImage(null);
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-user`,
        text,
        imageUri: imageToSend,
        role: "user",
      },
    ]);

    try {
      let conversationId = currentConversationRef.current;
      if (conversationId == null) {
        conversationId = await createConversation(text || "Image question");
      }

      const formData = new FormData();
      formData.append("userId", String(userId));
      formData.append("conversationId", String(conversationId));
      formData.append("message", text);

      if (imageToSend) {
        const extensionMatch = imageToSend.split("?")[0].match(/\.([a-zA-Z0-9]+)$/);
        const extension = extensionMatch ? extensionMatch[1].toLowerCase() : "jpg";
        const mimeType = extension === "png" ? "image/png"
          : extension === "webp" ? "image/webp"
          : extension === "gif" ? "image/gif"
          : "image/jpeg";

        if (Platform.OS === "web") {
          const imageResponse = await fetch(imageToSend);
          const imageBlob = await imageResponse.blob();
          formData.append("image", imageBlob, `study-image.${extension}`);
        } else {
          formData.append("image", {
            uri: imageToSend,
            name: `study-image.${extension}`,
            type: mimeType,
          });
        }
      }

      const response = await fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error(await getErrorMessage(response));

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || data.message || "Unable to get an AI response.");
      }

      const reply = typeof data.reply === "string" ? data.reply.trim() : "";
      if (!reply) throw new Error("AI returned an empty response.");

      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          text: reply,
          role: "assistant",
        },
      ]);

      historyRef.current = [
        ...historyRef.current,
        { role: "user", content: promptText },
        { role: "assistant", content: reply },
      ].slice(-10);

      await loadConversations();
    } catch (error) {
      console.error("StudyKaro AI error:", error);
      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-error`,
          text: "Sorry, I couldn't complete that request.\\n\\n" + error.message,
          role: "error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // HANDLE TEXT INPUT
  const handleSend = () => {
    sendMessage();
  };

  // SCROLL TO BOTTOM
  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({
        animated: true,
      });
    }
  }, [messages, loading]);

  // LOAD CONVERSATIONS ON START
  useEffect(() => {
    loadConversations();
  }, []);

  // FORMAT DATE
  const formatDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleDateString();
  };

  // RENDER MESSAGE
  const renderMessage = (item) => {
    const isUser = item.role === "user";
    const isError = item.role === "error";

    return (
      <View
        key={item.id}
        style={[
          styles.messageRow,
          isUser && styles.userMessageRow,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Ionicons
              name="sparkles"
              size={18}
              color={COLORS.pink}
            />
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser && styles.userBubble,
            isError && styles.errorBubble,
          ]}
        >
          {item.imageUri && (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.chatMessageImage}
              resizeMode="cover"
            />
          )}

          {!!item.text && <Text
            style={[
              styles.messageText,
              isUser && styles.userMessageText,
              isError && styles.errorMessageText,
            ]}
          >
            {item.text}
          </Text>}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Pressable
          onPress={() => setSidebarVisible(true)}
          style={styles.headerButton}
        >
          <Ionicons
            name="menu"
            size={25}
            color={COLORS.text}
          />
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            StudyKaro AI
          </Text>

          <Text style={styles.headerSubtitle}>
            Your study assistant
          </Text>
        </View>

        <Pressable
          onPress={newChat}
          style={styles.headerButton}
        >
          <Ionicons
            name="create-outline"
            size={24}
            color={COLORS.pink}
          />
        </Pressable>
      </View>

      {/* CHAT AREA */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <View style={styles.welcomeContainer}>
            <View style={styles.welcomeIcon}>
              <Ionicons
                name="sparkles"
                size={35}
                color={COLORS.pink}
              />
            </View>

            <Text style={styles.welcomeTitle}>
              Hi! I'm StudyKaro AI
            </Text>

            <Text style={styles.welcomeSubtitle}>
              Ask me anything about your studies.
              I'm here to help you learn.
            </Text>

            <View style={styles.suggestionsContainer}>
              {SUGGESTIONS.map((suggestion, index) => (
                <Pressable
                  key={index}
                  style={styles.suggestionButton}
                  onPress={() => sendMessage(suggestion)}
                >
                  <Text style={styles.suggestionText}>
                    {suggestion}
                  </Text>

                  <Ionicons
                    name="arrow-up"
                    size={17}
                    color={COLORS.pink}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          messages.map(renderMessage)
        )}

        {loading && (
          <View style={styles.loadingRow}>
            <View style={styles.aiAvatar}>
              <Ionicons
                name="sparkles"
                size={18}
                color={COLORS.pink}
              />
            </View>

            <View style={styles.loadingBubble}>
              <ActivityIndicator
                size="small"
                color={COLORS.pink}
              />

              <Text style={styles.loadingText}>
                Thinking...
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* INPUT AREA */}
      <KeyboardAvoidingView
        behavior={
          Platform.OS === "ios" ? "padding" : undefined
        }
      >
        <View style={styles.inputArea}>
          {/* SELECTED IMAGE PREVIEW */}
          {selectedImage && (
            <View style={styles.imagePreviewContainer}>
              <Image
                source={{ uri: selectedImage }}
                style={styles.imagePreview}
              />

              <Pressable
                onPress={() => setSelectedImage(null)}
                style={styles.removeImageButton}
              >
                <Ionicons
                  name="close"
                  size={16}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          )}

          <View style={styles.inputBox}>
            {/* GALLERY BUTTON */}
            <Pressable
              onPress={pickImage}
              style={styles.galleryButton}
            >
              <Ionicons
                name="image-outline"
                size={23}
                color={COLORS.pink}
              />
            </Pressable>

            <TextInput
              style={styles.input}
              placeholder="Ask anything about your studies..."
              placeholderTextColor={COLORS.secondary}
              value={message}
              onChangeText={setMessage}
              multiline
              editable={!loading}
              onSubmitEditing={handleSend}
            />

            {/* MICROPHONE */}
            <Pressable
              onPress={handleMicPress}
              style={[
                styles.micButton,
                isRecording && styles.recordingButton,
              ]}
            >
              <Ionicons
                name={isRecording ? "stop" : "mic"}
                size={22}
                color={
                  isRecording
                    ? "#FFFFFF"
                    : COLORS.pink
                }
              />
            </Pressable>

            {/* SEND */}
            <Pressable
              onPress={handleSend}
              disabled={(!message.trim() && !selectedImage) || loading}
              style={[
                styles.sendButton,
                ((!message.trim() && !selectedImage) || loading) &&
                  styles.disabledSendButton,
              ]}
            >
              <Ionicons
                name="arrow-up"
                size={22}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          {isRecording && (
            <Text style={styles.recordingText}>
              Recording... Tap stop when finished.
            </Text>
          )}

          <Text style={styles.footerText}>
            StudyKaro AI can make mistakes. Verify important information.
          </Text>
        </View>
      </KeyboardAvoidingView>

      {/* SIDEBAR */}
      <Modal
        visible={sidebarVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSidebarVisible(false)}
      >
        <View style={styles.modalBackground}>
          <TouchableWithoutFeedback
            onPress={() => setSidebarVisible(false)}
          >
            <View style={styles.modalOverlay} />
          </TouchableWithoutFeedback>

          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>
                Your Chats
              </Text>

              <Pressable
                onPress={() => setSidebarVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={COLORS.text}
                />
              </Pressable>
            </View>

            <Pressable
              style={styles.newChatButton}
              onPress={newChat}
            >
              <Ionicons
                name="add"
                size={21}
                color="#FFFFFF"
              />

              <Text style={styles.newChatText}>
                New Chat
              </Text>
            </Pressable>

            <ScrollView
              style={styles.conversationList}
              showsVerticalScrollIndicator={false}
            >
              {conversations.length === 0 ? (
                <Text style={styles.emptyConversationText}>
                  No conversations yet.
                </Text>
              ) : (
                conversations.map((conversation, index) => {
                  const id =
                    conversation.id ||
                    conversation.conversationId;

                  return (
                    <Pressable
                      key={id || index}
                      style={[
                        styles.conversationItem,
                        currentConversationId === id &&
                          styles.activeConversation,
                      ]}
                      onPress={() => loadConversation(id)}
                    >
                      <View style={styles.conversationInfo}>
                        <Text
                          style={styles.conversationTitle}
                          numberOfLines={1}
                        >
                          {conversation.title ||
                            "New conversation"}
                        </Text>

                        <Text style={styles.conversationDate}>
                          {formatDate(
                            conversation.created_at ||
                              conversation.createdAt
                          )}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => {
                          setConversationToDelete(id);
                          setShowDeleteModal(true);
                        }}
                        style={styles.deleteButton}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={COLORS.danger}
                        />
                      </Pressable>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.sidebarFooter}>
              <Ionicons
                name="school-outline"
                size={20}
                color={COLORS.pink}
              />

              <Text style={styles.sidebarFooterText}>
                StudyKaro AI Assistant
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* DELETE CONFIRMATION */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.deleteModalBackground}>
          <View style={styles.deleteModal}>
            <Ionicons
              name="trash-outline"
              size={35}
              color={COLORS.danger}
            />

            <Text style={styles.deleteModalTitle}>
              Delete Conversation?
            </Text>

            <Text style={styles.deleteModalText}>
              This conversation will be permanently deleted.
            </Text>

            <View style={styles.deleteModalActions}>
              <Pressable
                style={styles.cancelDeleteButton}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.cancelDeleteText}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                style={styles.confirmDeleteButton}
                onPress={deleteConversation}
              >
                <Text style={styles.confirmDeleteText}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    height: 70,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitleContainer: {
    flex: 1,
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 2,
  },

  chatArea: {
    flex: 1,
  },

  chatContent: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingVertical: 20,
  },

  welcomeContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 30,
  },

  welcomeIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: COLORS.lightPink,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  welcomeTitle: {
    fontSize: 23,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },

  welcomeSubtitle: {
    fontSize: 14,
    color: COLORS.secondary,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 10,
    maxWidth: 300,
  },

  suggestionsContainer: {
    width: "100%",
    marginTop: 30,
    gap: 10,
  },

  suggestionButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  suggestionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "500",
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
    gap: 9,
  },

  userMessageRow: {
    justifyContent: "flex-end",
  },

  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: COLORS.lightPink,
    justifyContent: "center",
    alignItems: "center",
  },

 messageBubble: {
    maxWidth: "82%",
    backgroundColor: COLORS.aiBubble,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  userBubble: {
    backgroundColor: COLORS.userBubble,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 4,
    borderColor: "#F8D3E1",
  },

  errorBubble: {
    backgroundColor: "#FFF1F0",
    borderColor: "#FFCDD2",
  },

  messageText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
  },

  userMessageText: {
    color: COLORS.text,
  },

  errorMessageText: {
    color: COLORS.danger,
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 15,
  },

  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 13,
  },

  inputArea: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 25 : 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  chatMessageImage: {
    width: 220,
    height: 180,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: COLORS.lightPink,
  },

  imagePreviewContainer: {
    position: "relative",
    alignSelf: "flex-start",
    marginBottom: 12,
    marginLeft: 8,
  },

  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },

  removeImageButton: {
    position: "absolute",
    right: -8,
    top: -8,
    backgroundColor: "#333333",
    borderRadius: 15,
    padding: 4,
  },

  inputBox: {
    minHeight: 52,
    maxHeight: 130,
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 25,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  galleryButton: {
    width: 38,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 5,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    maxHeight: 110,
    paddingHorizontal: 5,
    paddingVertical: 9,
    outlineStyle: "none",
  },

  micButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 5,
    backgroundColor: COLORS.lightPink,
  },

  recordingButton: {
    backgroundColor: COLORS.pink,
  },

  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 6,
    backgroundColor: COLORS.pink,
  },

  disabledSendButton: {
    opacity: 0.45,
  },

  recordingText: {
    fontSize: 12,
    color: COLORS.pink,
    textAlign: "center",
    marginTop: 7,
  },

  footerText: {
    fontSize: 10,
    color: COLORS.secondary,
    textAlign: "center",
    marginTop: 8,
  },

  modalBackground: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.3)",
  },

  modalOverlay: {
    flex: 1,
  },

  sidebar: {
    width: "82%",
    maxWidth: 350,
    backgroundColor: COLORS.surface,
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  sidebarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  sidebarTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: COLORS.text,
  },

  newChatButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.pink,
    borderRadius: 12,
    paddingVertical: 13,
    marginBottom: 20,
  },

  newChatText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  conversationList: {
    flex: 1,
  },

  emptyConversationText: {
    textAlign: "center",
    color: COLORS.secondary,
    marginTop: 25,
    fontSize: 13,
  },

  conversationItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 5,
  },

  activeConversation: {
    backgroundColor: COLORS.lightPink,
  },

  conversationInfo: {
    flex: 1,
  },

  conversationTitle: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: "500",
  },

  conversationDate: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },

  deleteButton: {
    padding: 9,
  },

  sidebarFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 16,
  },

  sidebarFooterText: {
    fontSize: 12,
    color: COLORS.secondary,
  },

  deleteModalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  deleteModal: {
    width: "100%",
    maxWidth: 330,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
  },

  deleteModalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 15,
  },

  deleteModalText: {
    fontSize: 13,
    color: COLORS.secondary,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },

  deleteModalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 22,
    width: "100%",
  },

  cancelDeleteButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
  },

  cancelDeleteText: {
    color: COLORS.text,
    fontWeight: "600",
  },

  confirmDeleteButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.danger,
    alignItems: "center",
  },

  confirmDeleteText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});